import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uid, useFinance, useRefresh } from "@/lib/data";
import { byCategory, byMonth, currentMonth, money, monthKey, totals } from "@/lib/finance";
import { NeuButton, PageHeader, Panel, Stat, Bar } from "@/components/neu";
import { CashflowChart, CategoryDonut, legendColor } from "@/components/charts";
import { TxList } from "@/components/tx-list";
import { useState } from "react";
import { Plus, ArrowUpRight, CalendarDays, Trash2 } from "lucide-react";
import { monthLabel } from "@/lib/finance";
import { fieldCls } from "@/components/neu";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Money Point" }, { name: "description", content: "Your monthly income, spending, budgets and upcoming bills." }, { property: "og:title", content: "Dashboard — Money Point" }, { property: "og:description", content: "A clear overview of your money, budgets and goals." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { accounts, transactions, goals, budgets, recurring } = useFinance();
  const refresh = useRefresh();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth());
  const months = [...new Set([currentMonth(), ...transactions.map((t) => monthKey(t.occurred_at))])].sort().reverse();
  const [clearing, setClearing] = useState(false);
  const hasData = accounts.length + transactions.length + goals.length + budgets.length + recurring.length > 0;
  async function resetAll() {
    if (!confirm("Remove ALL your data (accounts, transactions, budgets, goals, recurring) and start from zero? This cannot be undone.")) return;
    setClearing(true);
    try {
      const id = await uid();
      for (const table of ["transactions", "recurring", "goals", "budgets", "accounts"] as const) {
        const { error } = await supabase.from(table).delete().eq("user_id", id);
        if (error) throw error;
      }
      toast.success("All data removed — you're starting fresh");
    } catch { toast.error("Could not remove all data. Please try again."); }
    finally { await refresh(); setClearing(false); }
  }
  const month = transactions.filter((t) => monthKey(t.occurred_at) === selectedMonth);
  const t = totals(month);
  const cats = byCategory(month).slice(0, 5);
  const balance = accounts.reduce((s, a) => s + a.balance, 0);
  const spending = new Map(byCategory(month).map((c) => [c.name, c.value]));
  return (
    <>
      <PageHeader title="Overview" sub={accounts.some((a) => a.is_demo) ? "You're viewing sample data" : monthLabel(selectedMonth)}
        action={<div className="flex flex-wrap gap-3"><select aria-label="Overview month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className={fieldCls + " w-auto"}>{months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}</select><Link to="/transactions" className="neu-sm inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-primary"><Plus className="h-4 w-4" />Add transaction</Link></div>} />
      {hasData && <div className="mb-6"><NeuButton disabled={clearing} onClick={resetAll} className="max-w-full text-expense"><Trash2 className="h-4 w-4 shrink-0" /><span>{clearing ? "Removing data…" : "Clear all data & start from zero"}</span></NeuButton></div>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Account balance" value={money(balance)} delay={0} />
        <Stat label="Income" value={money(t.income)} tone="income" delay={60} />
        <Stat label="Spent" value={money(t.expense)} tone="expense" delay={120} />
        <Stat label="Monthly net" value={money(t.net)} tone={t.net < 0 ? "expense" : "income"} delay={180} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2" delay={200}>
          <h2 className="mb-4 font-semibold">Cash flow · all months</h2>
          {transactions.length ? <CashflowChart data={byMonth(transactions)} /> : <div className="grid min-h-52 place-content-center gap-3 text-center"><p className="text-sm text-muted-foreground">No income or expenses yet.</p><Link to="/transactions" className="text-sm font-semibold text-primary">Add your first transaction →</Link></div>}
        </Panel>
        <Panel delay={260}>
          <h2 className="mb-2 font-semibold">Spending · {monthLabel(selectedMonth)}</h2>
          {cats.length ? <CategoryDonut data={cats} height={180} /> : <p className="py-16 text-center text-sm text-muted-foreground">No spending this month.</p>}
          <ul className="mt-2 space-y-2 text-sm">
            {cats.map((c, i) => (
              <li key={c.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: legendColor(i) }} />{c.name}<span className="ml-auto font-semibold">{money(c.value)}</span></li>
            ))}
          </ul>
        </Panel>
        <Panel className="lg:col-span-2" delay={320}>
          <div className="flex items-center justify-between"><h2 className="font-semibold">Latest activity</h2><Link to="/transactions" className="text-sm text-primary">View all</Link></div>
          {transactions.length ? <TxList txs={transactions.slice(0, 6)} /> : <p className="py-8 text-center text-sm text-muted-foreground">No transactions yet.</p>}
        </Panel>
        <Panel delay={380}>
          <h2 className="mb-4 font-semibold">Goals</h2>
          <div className="space-y-5">
            {!goals.length && <Link to="/goals" className="inline-flex items-center gap-2 text-sm text-primary">Create a savings goal <ArrowUpRight className="h-4 w-4" /></Link>}
            {goals.map((g) => (
              <div key={g.id}>
                <div className="mb-2 flex justify-between gap-3 text-sm"><span className="min-w-0 break-words">{g.name}</span><span className="text-muted-foreground">{g.target > 0 ? Math.round((g.saved / g.target) * 100) : 0}%</span></div>
                <Bar pct={g.target > 0 ? g.saved / g.target : 0} />
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel><div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Budget status · {monthLabel(selectedMonth)}</h2><Link to="/budgets" aria-label="Manage budgets" className="text-primary"><ArrowUpRight className="h-4 w-4" /></Link></div>
          {!budgets.length && <Link to="/budgets" className="text-sm text-primary">Set your first budget →</Link>}
          <div className="space-y-4">{budgets.map((b) => { const used = spending.get(b.category) ?? 0; const pct = b.monthly_limit > 0 ? used / b.monthly_limit : 0; return <div key={b.id}><div className="mb-2 flex flex-wrap justify-between gap-2 text-sm"><span>{b.category}</span><span className={pct >= 1 ? "text-expense" : "text-muted-foreground"}>{money(Math.abs(b.monthly_limit - used))} {used > b.monthly_limit ? "over" : "left"}</span></div><Bar pct={pct} tone={pct >= 1 ? "danger" : pct >= 0.8 ? "warning" : undefined} /></div>; })}</div>
        </Panel>
        <Panel><div className="mb-4 flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold"><CalendarDays className="h-4 w-4 text-primary" />Next payments</h2><Link to="/recurring" aria-label="Manage recurring payments" className="text-primary"><ArrowUpRight className="h-4 w-4" /></Link></div>
          {!recurring.length && <p className="text-sm text-muted-foreground">No recurring payments.</p>}
          <ul className="divide-y divide-border">{recurring.slice(0, 4).map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{r.name}</p><p className="text-xs text-muted-foreground">{new Date(r.next_date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p></div><span className="shrink-0 text-sm font-semibold">{money(r.amount)}</span></li>)}</ul>
        </Panel>
      </div>
    </>
  );
}
