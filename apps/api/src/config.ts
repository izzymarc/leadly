import "dotenv/config";

function env(name: string, fallback = ""): string {
  return process.env[name] ?? fallback;
}

export const config = {
  port: Number(env("PORT", "3001")),
  nodeEnv: env("NODE_ENV", "development"),
  demoMode: env("DEMO_MODE", "true") === "true" || !env("SUPABASE_URL"),
  jwtSecret: env("JWT_SECRET", "leadly-dev-secret-change-in-production"),
  supabaseUrl: env("SUPABASE_URL"),
  supabaseServiceKey: env("SUPABASE_SERVICE_ROLE_KEY"),
  supabaseAnonKey: env("SUPABASE_ANON_KEY"),
  dialogApiUrl: env("DIALOG_API_URL", "https://waba-v2.360dialog.io"),
  dialogWebhookVerifyToken: env("DIALOG_WEBHOOK_VERIFY_TOKEN", "leadly-verify-token"),
  paystackSecretKey: env("PAYSTACK_SECRET_KEY"),
  paystackPublicKey: env("PAYSTACK_PUBLIC_KEY"),
  paystackWebhookSecret: env("PAYSTACK_WEBHOOK_SECRET"),
  webAppUrl: env("WEB_APP_URL", "http://localhost:5173"),
  apiPublicUrl: env("API_PUBLIC_URL", "http://localhost:3001"),
  internalJobSecret: env("INTERNAL_JOB_SECRET", "leadly-jobs-dev"),
  openaiApiKey: env("OPENAI_API_KEY"),
  transactionFeePercent: 0.008,
};
