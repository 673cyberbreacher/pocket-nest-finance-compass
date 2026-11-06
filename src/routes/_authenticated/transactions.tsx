import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { uid, useFinance, useRefresh } from "@/lib/data";
import { CATEGORIES, categorize, totals, money } from "@/lib/finance";
import { NeuButton, PageHeader, Panel, fieldCls } from "@/components/neu";
import { TxList } from "@/components/tx-list";

export const Route = createFileRoute("/_authenticated/transactions")({
  head: () => ({ meta: [{ title: "Transactions — Money Point" }] }),
  component: Transactions,
});

function Transactions() {
  const { transactions, accounts } = useFinance();
  const refresh = useRefresh();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [type, setType] = useState<"all" | "in" | "out">("all");
  const [month, setMonth] = useState("all");
  const [adding, setAdding] = useState(false);

  const months = [...new Set(transactions.map((t) => t.occurred_at.slice(0, 7)))];
  const list = useMemo(() => transactions.filter((t) =>
    (!q || t.description.toLowerCase().includes(q.toLowerCase())) &&
    (cat === "all" || t.category === cat) &&
    (type === "all" || (type === "in" ? t.amount > 0 : t.amount < 0)) &&
    (month === "all" || t.occurred_at.startsWith(month))), [transactions, q, cat, type, month]);
  const sum = totals(list);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const description = String(f.get("description"));
    const raw = Number(f.get("amount"));
    const amount = f.get("kind") === "income" ? Math.abs(raw) : -Math.abs(raw);
    const chosen = String(f.get("category"));
    const { error } = await supabase.from("transactions").insert({
      user_id: await uid(), description, amount, occurred_at: String(f.get("date")),
      account_id: (f.get("account") as string) || null,
      category: chosen === "auto" ? categorize(description, amount) : chosen,
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Transaction added");
    setAdding(false);
    refresh();
  }
  async function del(id: string) {
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) toast.error(error.message); else refresh();
  }

  return (
    <>
      <PageHeader title="Transactions" sub={`${list.length} shown · in ${money(sum.income)} · out ${money(sum.expense)}`}
        action={<NeuButton onClick={() => setAdding(!adding)} className="text-primary">{adding ? "Close" : "Add manually"}</NeuButton>} />
      {adding && (
        <Panel className="mb-6">
          <form onSubmit={add} className="grid gap-3 sm:grid-cols-3">
            <input name="description" required placeholder="Description (e.g. Swiggy)" className={fieldCls + " sm:col-span-2"} />
            <input name="amount" type="number" min="1" step="0.01" required placeholder="Amount" className={fieldCls} />
            <select name="kind" className={fieldCls}><option value="expense">Expense</option><option value="income">Income</option></select>
            <select name="category" className={fieldCls}><option value="auto">Auto-categorise</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            <input name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className={fieldCls} />
            <select name="account" className={fieldCls + " sm:col-span-2"}><option value="">No account</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
            <NeuButton className="text-primary">Save</NeuButton>
          </form>
        </Panel>
      )}
      <Panel>
        <div className="mb-4 grid gap-3 md:grid-cols-4">
          <label className="relative md:col-span-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className={fieldCls + " pl-9"} />
          </label>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className={fieldCls}><option value="all">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <select value={month} onChange={(e) => setMonth(e.target.value)} className={fieldCls}><option value="all">All months</option>{months.map((m) => <option key={m}>{m}</option>)}</select>
          <div className="flex gap-2">
            {(["all", "in", "out"] as const).map((k) => <NeuButton key={k} active={type === k} onClick={() => setType(k)} className="flex-1 capitalize">{k}</NeuButton>)}
          </div>
        </div>
        <TxList txs={list} onDelete={del} />
      </Panel>
    </>
  );
}
