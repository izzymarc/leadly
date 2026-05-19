import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { getSupabaseAdmin, isSupabaseEnabled } from "../lib/supabase.js";
import { store } from "../store/index.js";

export interface AuthUser {
  id: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      businessId?: string;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const token = header.slice(7);

  try {
    if (isSupabaseEnabled() && !config.demoMode) {
      const { data, error } = await getSupabaseAdmin().auth.getUser(token);
      if (error || !data.user) {
        res.status(401).json({ error: "Invalid token" });
        return;
      }
      req.user = { id: data.user.id, email: data.user.email ?? "" };
    } else {
      const payload = jwt.verify(token, config.jwtSecret) as AuthUser;
      req.user = payload;
    }

    const business = await store.getBusinessByOwner(req.user.id);
    if (business) req.businessId = business.id;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

export function requireBusiness(req: Request, res: Response, next: NextFunction): void {
  if (!req.businessId) {
    res.status(400).json({ error: "Complete onboarding first" });
    return;
  }
  next();
}
