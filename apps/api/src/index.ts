import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { runFollowUpJob } from "./jobs/follow-up.js";
import { runPaymentReminderJob } from "./jobs/payment-reminders.js";
import { authRouter } from "./routes/auth.js";
import { businessRouter } from "./routes/business.js";
import { importsRouter } from "./routes/imports.js";
import { invoicesRouter } from "./routes/invoices.js";
import { leadsRouter } from "./routes/leads.js";
import { webhooksRouter } from "./routes/webhooks.js";
import { seedDemoData } from "./seed.js";

const app = express();

const corsOrigins = [
  config.webAppUrl,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://leadly-app.netlify.app",
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (corsOrigins.includes(origin)) return callback(null, true);
      if (/^https:\/\/[\w-]+--leadly-app\.netlify\.app$/.test(origin)) {
        return callback(null, true);
      }
      callback(null, false);
    },
    credentials: true,
  }),
);
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "leadly-api",
    demoMode: config.demoMode,
  });
});

app.use("/api/auth", authRouter);
app.use("/api/business", businessRouter);
app.use("/api/leads", leadsRouter);
app.use("/api/invoices", invoicesRouter);
app.use("/api/imports", importsRouter);
app.use("/webhooks", webhooksRouter);

app.post("/internal/jobs/follow-up", async (req, res) => {
  if (req.headers["x-job-secret"] !== config.internalJobSecret) {
    res.sendStatus(401);
    return;
  }
  res.json({ sent: await runFollowUpJob() });
});

app.post("/internal/jobs/payment-reminders", async (req, res) => {
  if (req.headers["x-job-secret"] !== config.internalJobSecret) {
    res.sendStatus(401);
    return;
  }
  res.json({ sent: await runPaymentReminderJob() });
});

async function start() {
  await seedDemoData();
  app.listen(config.port, () => {
    console.log(`Leadly API on http://localhost:${config.port}`);
    console.log(`Demo mode: ${config.demoMode}`);
    console.log(`Demo login: demo@leadly.app / demo1234`);
  });
}

start();
