import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uid, useFinance, useRefresh } from "@/lib/data";
import { CATEGORIES, byCategory, currentMonth, money, monthKey } from "@/lib/finance";
import { Bar, NeuButton, PageHeader, Panel, fieldCls } from "@/components/neu";

export const Route = createFileRoute("/_authenticated/budgets")({
  head: () => ({ meta: [{ title: "Budgets — Money Point" }, { name: "description", content: "Manage monthly category limits and track budget progress." }, { property: "og:title", content: "Budgets — Money Point" }, { property: "og:description", content: "Manage monthly category limits and track budget progress." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Budgets,
});

function Budgets() {
  const { budgets, transactions } = useFinance();
  const refresh = useRefresh();
  const spent = new Map(byCategory(transactions.filter((t) => monthKey(t.occurred_at) === currentMonth())).map((c) => [c.name, c.value]));

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.from("budgets").upsert(
      { user_id: await uid(), category: String(f.get("category")), monthly_limit: Number(f.get("limit")) },
      { onConflict: "user_id,category" });
    if (error) { toast.error(error.message); return; }
    e.currentTarget.reset(); refresh();
  }
  async function del(id: string) { await supabase.from("budgets").delete().eq("id", id); refresh(); }

  return (
    <>
      <PageHeader title="Budgets" sub="Monthly limits by category" />
      <Panel className="mb-6">
        <form onSubmit={save} className="flex flex-wrap gap-3">
          <select name="category" className={fieldCls + " max-w-xs"}>{CATEGORIES.filter((c) => c !== "Income").map((c) => <option key={c}>{c}</option>)}</select>
          <input name="limit" type="number" min="1" required placeholder="Monthly limit" className={fieldCls + " max-w-xs"} />
          <NeuButton className="text-primary">Set budget</NeuButton>
        </form>
      </Panel>
      <div className="grid gap-5 md:grid-cols-2">
        {budgets.map((b, i) => {
          const s = spent.get(b.category) ?? 0, pct = s / b.monthly_limit;
          return (
            <Panel key={b.id} delay={i * 50}>
              <div className="mb-3 flex items-baseline justify-between">
                <h3 className="font-semibold">{b.category}</h3>
                <button onClick={() => del(b.id)} className="text-xs text-muted-foreground hover:text-expense">Remove</button>
              </div>
              <Bar pct={pct} tone={pct >= 1 ? "danger" : pct >= 0.8 ? "warning" : undefined} />
              <p className="mt-3 text-sm text-muted-foreground">{money(s)} of {money(b.monthly_limit)} · {pct >= 1 ? `${money(s - b.monthly_limit)} over` : `${money(b.monthly_limit - s)} left`}</p>
            </Panel>
          );
        })}
      </div>
    </>
  );
}
