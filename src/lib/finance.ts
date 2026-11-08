export const CATEGORIES = [
  "Income", "Housing", "Food & Dining", "Groceries", "Shopping", "Transport",
  "Bills", "Subscriptions", "Health", "Entertainment", "Investments", "Other",
] as const;

// Keyword rules: first match wins. Used for manual entries and any future synced feed.
const RULES: [string, RegExp][] = [
  ["Income", /salary|payroll|freelance|upwork|refund|interest credit|dividend/i],
  ["Housing", /rent|nobroker|maintenance|society/i],
  ["Groceries", /bigbasket|blinkit|instamart|zepto|dmart|grocery|grofers/i],
  ["Food & Dining", /swiggy|zomato|restaurant|cafe|starbucks|domino|mcdonald/i],
  ["Subscriptions", /netflix|spotify|prime video|hotstar|youtube premium|icloud/i],
  ["Transport", /uber|ola|rapido|metro|petrol|fuel|indian oil|hpcl|irctc/i],
  ["Shopping", /amazon|flipkart|myntra|ajio|nykaa|meesho/i],
  ["Bills", /electricity|bescom|jio|airtel|broadband|fiber|water|gas|insurance/i],
  ["Health", /pharmacy|apollo|hospital|clinic|medplus|1mg/i],
  ["Entertainment", /pvr|inox|bookmyshow|steam|cinema/i],
  ["Investments", /sip|zerodha|groww|mutual fund|ppf|nps/i],
];

export function categorize(description: string, amount: number): string {
  for (const [cat, re] of RULES) if (re.test(description)) return cat;
  return amount > 0 ? "Income" : "Other";
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const money = (n: number) => inr.format(n);

export type Tx = { id: string; occurred_at: string; description: string; amount: number; category: string; source: string; account_id: string | null };

export function filterTransactions(txs: Tx[], filters: { query: string; category: string; type: "all" | "in" | "out"; month: string; account: string }) {
  const query = filters.query.trim().toLowerCase();
  return txs.filter((t) =>
    (!query || t.description.toLowerCase().includes(query)) &&
    (filters.category === "all" || t.category === filters.category) &&
    (filters.type === "all" || (filters.type === "in" ? t.amount > 0 : t.amount < 0)) &&
    (filters.month === "all" || monthKey(t.occurred_at) === filters.month) &&
    (filters.account === "all" || t.account_id === filters.account));
}

export function transactionsCsv(txs: Tx[]) {
  const cell = (value: string | number) => {
    const text = String(value);
    const safe = typeof value === "string" && /^[=+\-@\t\r\n]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return [["date", "description", "category", "amount"], ...txs.map((t) => [t.occurred_at, t.description, t.category, t.amount])]
    .map((row) => row.map(cell).join(",")).join("\r\n");
}

export function downloadTransactions(txs: Tx[], filename: string) {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + transactionsCsv(txs)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const monthKey = (d: string) => d.slice(0, 7);

export function totals(txs: Tx[]) {
  let income = 0, expense = 0;
  for (const t of txs) t.amount > 0 ? (income += t.amount) : (expense += -t.amount);
  return { income, expense, net: income - expense };
}

export function byCategory(txs: Tx[]) {
  const m = new Map<string, number>();
  for (const t of txs) if (t.amount < 0) m.set(t.category, (m.get(t.category) ?? 0) - t.amount);
  return [...m].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

export function byMonth(txs: Tx[]) {
  const m = new Map<string, { month: string; income: number; expense: number }>();
  for (const t of txs) {
    const k = monthKey(t.occurred_at);
    const row = m.get(k) ?? { month: k, income: 0, expense: 0 };
    t.amount > 0 ? (row.income += t.amount) : (row.expense += -t.amount);
    m.set(k, row);
  }
  return [...m.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export const currentMonth = () => new Date().toISOString().slice(0, 7);
export const monthLabel = (k: string) =>
  new Date(k + "-01T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "numeric" });

export type Notice = { id: string; tone: "warning" | "info" | "danger"; text: string };

export function notifications(
  txs: Tx[],
  budgets: { category: string; monthly_limit: number }[],
  recurring: { name: string; amount: number; next_date: string }[],
  today = new Date(),
): Notice[] {
  const month = today.toISOString().slice(0, 7);
  const spent = new Map(byCategory(txs.filter((t) => monthKey(t.occurred_at) === month)).map((c) => [c.name, c.value]));
  const out: Notice[] = [];
  for (const b of budgets) {
    const s = spent.get(b.category) ?? 0;
    const pct = s / Number(b.monthly_limit);
    if (pct >= 1) out.push({ id: "b-" + b.category, tone: "danger", text: `${b.category} budget exceeded (${money(s)} of ${money(b.monthly_limit)})` });
    else if (pct >= 0.8) out.push({ id: "b-" + b.category, tone: "warning", text: `${b.category} at ${Math.round(pct * 100)}% of budget` });
  }
  for (const r of recurring) {
    const days = Math.ceil((new Date(r.next_date + "T00:00:00").getTime() - today.getTime()) / 86400000);
    if (days >= 0 && days <= 7) out.push({ id: "r-" + r.name, tone: "info", text: `${r.name} (${money(r.amount)}) due in ${days} day${days === 1 ? "" : "s"}` });
  }
  return out;
}
