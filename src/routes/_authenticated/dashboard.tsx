import { createFileRoute, Link } from "@tanstack/react-router";
import { useFinance } from "@/lib/data";
import { byCategory, byMonth, currentMonth, money, monthKey, totals } from "@/lib/finance";
import { PageHeader, Panel, Stat, Bar } from "@/components/neu";
import { CashflowChart, CategoryDonut, legendColor } from "@/components/charts";
import { TxList } from "@/components/tx-list";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Ledgerly" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { accounts, transactions, goals } = useFinance();
  const month = transactions.filter((t) => monthKey(t.occurred_at) === currentMonth());
  const t = totals(month);
  const cats = byCategory(month).slice(0, 5);
  const balance = accounts.reduce((s, a) => s + a.balance, 0);
  return (
    <>
      <PageHeader title="Overview" sub="This month at a glance" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Net balance" value={money(balance)} delay={0} />
        <Stat label="Income" value={money(t.income)} tone="income" delay={60} />
        <Stat label="Spent" value={money(t.expense)} tone="expense" delay={120} />
        <Stat label="Saved" value={t.income ? `${Math.round((t.net / t.income) * 100)}%` : "—"} delay={180} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2" delay={200}>
          <h2 className="mb-4 font-semibold">Cash flow</h2>
          <CashflowChart data={byMonth(transactions)} />
        </Panel>
        <Panel delay={260}>
          <h2 className="mb-2 font-semibold">Top categories</h2>
          <CategoryDonut data={cats} height={180} />
          <ul className="mt-2 space-y-2 text-sm">
            {cats.map((c, i) => (
              <li key={c.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: legendColor(i) }} />{c.name}<span className="ml-auto font-semibold">{money(c.value)}</span></li>
            ))}
          </ul>
        </Panel>
        <Panel className="lg:col-span-2" delay={320}>
          <div className="flex items-center justify-between"><h2 className="font-semibold">Recent</h2><Link to="/transactions" className="text-sm text-primary">View all</Link></div>
          <TxList txs={transactions.slice(0, 6)} />
        </Panel>
        <Panel delay={380}>
          <h2 className="mb-4 font-semibold">Goals</h2>
          <div className="space-y-5">
            {goals.map((g) => (
              <div key={g.id}>
                <div className="mb-2 flex justify-between text-sm"><span>{g.name}</span><span className="text-muted-foreground">{Math.round((g.saved / g.target) * 100)}%</span></div>
                <Bar pct={g.saved / g.target} />
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
