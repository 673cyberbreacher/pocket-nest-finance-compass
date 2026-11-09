import { describe, expect, it } from "vitest";
import { categorize, notifications, filterTransactions, transactionsCsv, type Tx } from "@/lib/finance";

describe("categorize", () => {
  it("maps known merchants", () => {
    expect(categorize("Swiggy order", -400)).toBe("Food & Dining");
    expect(categorize("Netflix", -649)).toBe("Subscriptions");
    expect(categorize("Salary — Acme", 100000)).toBe("Income");
  });
  it("falls back by sign", () => {
    expect(categorize("Random", -10)).toBe("Other");
    expect(categorize("Random", 10)).toBe("Income");
  });
});

describe("transaction filters and downloads", () => {
  const rows: Tx[] = [
    { id: "1", occurred_at: "2026-11-05", description: 'Cafe, "Lunch"', amount: -250, category: "Food & Dining", source: "manual", account_id: "bank" },
    { id: "2", occurred_at: "2026-10-05", description: "Salary", amount: 10000, category: "Income", source: "manual", account_id: "card" },
  ];
  const all = { query: "", category: "all", type: "all" as const, month: "all", account: "all" };
  it("combines search, category, direction, month and account", () => {
    expect(filterTransactions(rows, { query: "  CAFE ", category: "Food & Dining", type: "out", month: "2026-11", account: "bank" }).map((t) => t.id)).toEqual(["1"]);
    expect(filterTransactions(rows, { ...all, account: "missing" })).toEqual([]);
    expect(filterTransactions(rows, all)).toHaveLength(2);
  });
  it("exports quotes and commas without altering numeric expenses", () => {
    expect(transactionsCsv(rows)).toContain('"2026-11-05","Cafe, ""Lunch""","Food & Dining","-250"');
  });
  it("neutralizes spreadsheet formulas in descriptions", () => {
    const row = rows[0];
    if (!row) throw new Error("Missing transaction fixture");
    expect(transactionsCsv([{ ...row, description: '=HYPERLINK("bad")' }])).toContain('"\'=HYPERLINK(""bad"")"');
  });
});

describe("notifications", () => {
  const today = new Date("2026-11-10T00:00:00");
  const tx = (amount: number) => ({ id: "1", occurred_at: "2026-11-05", description: "x", amount, category: "Food & Dining", source: "demo", account_id: null });
  it("warns at 80% and flags over budget", () => {
    expect(notifications([tx(-850)], [{ category: "Food & Dining", monthly_limit: 1000 }], [], today)[0]?.tone).toBe("warning");
    expect(notifications([tx(-1200)], [{ category: "Food & Dining", monthly_limit: 1000 }], [], today)[0]?.tone).toBe("danger");
  });
  it("alerts recurring due within 7 days only", () => {
    expect(notifications([], [], [{ name: "Rent", amount: 1, next_date: "2026-11-15" }], today)).toHaveLength(1);
    expect(notifications([], [], [{ name: "Rent", amount: 1, next_date: "2026-11-30" }], today)).toHaveLength(0);
  });
});
