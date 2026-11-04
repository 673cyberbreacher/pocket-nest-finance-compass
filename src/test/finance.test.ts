import { describe, expect, it } from "vitest";
import { categorize, notifications } from "@/lib/finance";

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
