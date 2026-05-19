import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { config } from "../config.js";
import { getSupabaseAuth, isSupabaseEnabled } from "../lib/supabase.js";
import { requireAuth } from "../middleware/auth.js";
import { isDemoMode, store } from "../store/index.js";
import { supabaseStore } from "../store/supabase.js";

export const authRouter = Router();

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  phone: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

authRouter.post("/signup", async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { email, password, phone } = parsed.data;

  if (isSupabaseEnabled() && !isDemoMode) {
    try {
      const existing = await store.findUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: "Email already registered" });
        return;
      }
      const user = await supabaseStore.createUser({ email, password, phone });
      const { data, error } = await getSupabaseAuth().auth.signInWithPassword({ email, password });
      if (error || !data.session) {
        res.status(201).json({ user, token: null, message: "Account created. Please sign in." });
        return;
      }
      res.status(201).json({ user, token: data.session.access_token });
    } catch (e) {
      res.status(400).json({ error: e instanceof Error ? e.message : "Signup failed" });
    }
    return;
  }

  if (await store.findUserByEmail(email)) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await store.createUser({ email, passwordHash, phone });
  const token = jwt.sign({ id: user.id, email: user.email }, config.jwtSecret, {
    expiresIn: "30d",
  });

  res.status(201).json({ user, token });
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid credentials" });
    return;
  }

  const { email, password } = parsed.data;

  if (isSupabaseEnabled() && !isDemoMode) {
    try {
      const { data, error } = await getSupabaseAuth().auth.signInWithPassword({ email, password });
      if (error || !data.session || !data.user) {
        res.status(401).json({ error: "Invalid email or password" });
        return;
      }
      const user = await store.findUserById(data.user.id);
      res.json({
        user: user ?? {
          id: data.user.id,
          email: data.user.email ?? email,
          createdAt: data.user.created_at,
        },
        token: data.session.access_token,
      });
    } catch {
      res.status(401).json({ error: "Invalid email or password" });
    }
    return;
  }

  const record = await store.findUserByEmail(email);
  if (!record || !("passwordHash" in record)) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const valid = await bcrypt.compare(password, (record as { passwordHash: string }).passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const { passwordHash: _, ...user } = record as { passwordHash: string } & { id: string; email: string };
  const token = jwt.sign({ id: user.id, email: user.email }, config.jwtSecret, {
    expiresIn: "30d",
  });

  res.json({ user, token });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await store.findUserById(req.user!.id);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const business = await store.getBusinessByOwner(user.id);
  res.json({ user, business: business ?? null });
});
