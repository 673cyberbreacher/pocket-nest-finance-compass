import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useFinance } from "@/lib/data";
import { byCategory, byMonth, money, monthLabel, totals, downloadTransactions } from "@/lib/finance";
import { Download } from "lucide-react";
import { NeuButton, PageHeader, Panel, Stat } from "@/components/neu";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "Monthly reports — Money Point" }, { name: "description", content: "Review and download your monthly income and spending reports." }, { property: "og:title", content: "Monthly reports — Money Point" }, { property: "og:description", content: "Monthly totals, spending categories and largest expenses." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Reports,
});

function Reports() {
  const { transactions } = useFinance();
  const months = byMonth(transactions).map((m) => m.month).reverse();
  const [m, setM] = useState(months[0] ?? "");
  const txs = transactions.filter((t) => t.occurred_at.startsWith(m));
  const prev = transactions.filter((t) => t.occurred_at.startsWith(months[months.indexOf(m) + 1] ?? "none"));
  const t = totals(txs), p = totals(prev);
  const change = p.expense ? ((t.expense - p.expense) / p.expense) * 100 : 0;
  const biggest = [...txs].filter((x) => x.amount < 0).sort((a, b) => a.amount - b.amount).slice(0, 5);

  function csv() {
    downloadTransactions(txs, `money-point-report-${m}.csv`);
  }

  return (
    <>
      <PageHeader title="Monthly report" sub={m && monthLabel(m)}
        action={<div className="flex gap-2">
          <select aria-label="Report month" disabled={!months.length} value={m} onChange={(e) => setM(e.target.value)} className="neu-sm rounded-xl px-3 py-2 text-sm">{!months.length && <option value="">No reports yet</option>}{months.map((x) => <option key={x} value={x}>{monthLabel(x)}</option>)}</select>
          <NeuButton onClick={csv} disabled={!txs.length}><Download className="h-4 w-4" />Export CSV</NeuButton>
        </div>} />
      <div className="grid gap-5 sm:grid-cols-4">
        <Stat label="Income" value={money(t.income)} tone="income" />
        <Stat label="Expenses" value={money(t.expense)} tone="expense" />
        <Stat label="Net" value={money(t.net)} />
        <Stat label="vs last month" value={prev.length ? `${change > 0 ? "+" : ""}${change.toFixed(1)}%` : "—"} />
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Panel>
          <h2 className="mb-3 font-semibold">Category breakdown</h2>
          <table className="w-full text-sm"><tbody>
            {byCategory(txs).map((c) => (
              <tr key={c.name} className="border-b border-border last:border-0"><td className="py-2">{c.name}</td><td className="text-right text-muted-foreground">{t.expense ? Math.round((c.value / t.expense) * 100) : 0}%</td><td className="py-2 text-right font-semibold">{money(c.value)}</td></tr>
            ))}
          </tbody></table>
        </Panel>
        <Panel>
          <h2 className="mb-3 font-semibold">Largest expenses</h2>
          <ul className="space-y-3 text-sm">{biggest.map((x) => <li key={x.id} className="flex justify-between"><span>{x.description}</span><span className="font-semibold">{money(-x.amount)}</span></li>)}</ul>
        </Panel>
      </div>
    </>
  );
}
