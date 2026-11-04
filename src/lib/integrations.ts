// Registry of real data sources. None are wired yet: each needs the listed
// credentials + a server route (src/routes/api/public/sync/<id>.ts) that verifies
// webhooks and upserts into `transactions` with source = 'sync'.
export type Integration = {
  id: string;
  name: string;
  covers: string;
  credentials: string[];
  docs: string;
};

export const INTEGRATIONS: Integration[] = [
  { id: "setu-aa", name: "Account Aggregator (Setu / Finvu)", covers: "Bank accounts via RBI AA framework", credentials: ["SETU_CLIENT_ID", "SETU_CLIENT_SECRET"], docs: "https://docs.setu.co/data/account-aggregator" },
  { id: "plaid", name: "Plaid", covers: "US/EU/UK bank & card accounts", credentials: ["PLAID_CLIENT_ID", "PLAID_SECRET"], docs: "https://plaid.com/docs/" },
  { id: "razorpay", name: "Razorpay", covers: "UPI & card payments you receive", credentials: ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"], docs: "https://razorpay.com/docs/webhooks/" },
  { id: "stripe", name: "Stripe", covers: "Card payments & payouts", credentials: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"], docs: "https://docs.stripe.com/webhooks" },
];
