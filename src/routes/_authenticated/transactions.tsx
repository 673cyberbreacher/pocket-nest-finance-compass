import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Search, Plus, Download, X, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { uid, useFinance, useRefresh } from "@/lib/data";
import { CATEGORIES, categorize, totals, money, filterTransactions, downloadTransactions, monthLabel, type Tx } from "@/lib/finance";
import { NeuButton, PageHeader, Panel, fieldCls } from "@/components/neu";
import { TxList } from "@/components/tx-list";

export const Route = createFileRoute("/_authenticated/transactions")({
  head: () => ({ meta: [{ title: "Transactions — Money Point" }, { name: "description", content: "Search, edit and export your income and expenses." }, { property: "og:title", content: "Transactions — Money Point" }, { property: "og:description", content: "Your income and expenses, organized in one place." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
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
  const [editing, setEditing] = useState<Tx | null>(null);
  const [account, setAccount] = useState("all");
  const [busy, setBusy] = useState(false);

  const months = [...new Set(transactions.map((t) => t.occurred_at.slice(0, 7)))];
  const list = useMemo(() => filterTransactions(transactions, { query: q, category: cat, type, month, account }), [transactions, q, cat, type, month, account]);
  const filtered = Boolean(q || cat !== "all" || type !== "all" || month !== "all" || account !== "all");
  const sum = totals(list);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const description = String(f.get("description")).trim();
    const raw = Number(f.get("amount"));
    const amount = f.get("kind") === "income" ? Math.abs(raw) : -Math.abs(raw);
    const chosen = String(f.get("category"));
    if (!description || !Number.isFinite(raw) || raw <= 0) { toast.error("Enter a description and a positive amount"); return; }
    const values = { description, amount, occurred_at: String(f.get("date")),
      account_id: (f.get("account") as string) || null,
      category: chosen === "auto" ? categorize(description, amount) : chosen,
    };
    setBusy(true);
    try {
      const user_id = await uid();
      const { error } = editing
        ? await supabase.from("transactions").update(values).eq("id", editing.id).eq("user_id", user_id)
        : await supabase.from("transactions").insert({ ...values, user_id });
      if (error) throw error;
      toast.success(editing ? "Transaction updated" : "Transaction added");
      setAdding(false); setEditing(null); await refresh();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save transaction"); }
    finally { setBusy(false); }
  }
  async function del(id: string) {
    if (!confirm("Delete this transaction? This cannot be undone.")) return;
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) toast.error(error.message); else refresh();
  }

  return (
    <>
      <PageHeader title="Transactions" sub={`${list.length} shown · in ${money(sum.income)} · out ${money(sum.expense)}`}
        action={<div className="flex gap-2"><NeuButton onClick={() => downloadTransactions(list, "money-point-transactions.csv")} disabled={!list.length} title="Download filtered transactions"><Download className="h-4 w-4" />Export</NeuButton><NeuButton onClick={() => { setAdding(!adding); setEditing(null); }} disabled={busy} className="text-primary">{adding ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{adding ? "Close" : "Add transaction"}</NeuButton></div>} />
      {adding && (
        <Panel className="mb-6">
          <h2 className="mb-4 font-semibold">{editing ? "Edit transaction" : "New transaction"}</h2>
          <form key={editing?.id ?? "new"} onSubmit={add} className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs text-muted-foreground sm:col-span-2">Description<input name="description" required defaultValue={editing?.description} placeholder="Description (e.g. Swiggy)" className={fieldCls} /></label>
            <label className="space-y-1 text-xs text-muted-foreground">Amount<input name="amount" type="number" min="0.01" step="0.01" required defaultValue={editing ? Math.abs(editing.amount) : undefined} placeholder="Amount" className={fieldCls} /></label>
            <label className="space-y-1 text-xs text-muted-foreground">Type<select name="kind" defaultValue={editing && editing.amount > 0 ? "income" : "expense"} className={fieldCls}><option value="expense">Expense</option><option value="income">Income</option></select></label>
            <label className="space-y-1 text-xs text-muted-foreground">Category<select name="category" defaultValue={editing?.category ?? "auto"} className={fieldCls}><option value="auto">Auto-categorise</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="space-y-1 text-xs text-muted-foreground">Date<input name="date" type="date" required defaultValue={editing?.occurred_at ?? new Date().toISOString().slice(0, 10)} className={fieldCls} /></label>
            <label className="space-y-1 text-xs text-muted-foreground sm:col-span-2">Account<select name="account" defaultValue={editing?.account_id ?? ""} className={fieldCls}><option value="">No account</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
            <NeuButton disabled={busy} className="self-end text-primary"><Save className="h-4 w-4" />{busy ? "Saving…" : "Save"}</NeuButton>
          </form>
        </Panel>
      )}
      <Panel>
        <div className="mb-4 grid gap-3 md:grid-cols-4">
          <label className="relative md:col-span-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input aria-label="Search transactions" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className={fieldCls + " pl-9"} />
          </label>
          <select aria-label="Filter category" value={cat} onChange={(e) => setCat(e.target.value)} className={fieldCls}><option value="all">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <select aria-label="Filter month" value={month} onChange={(e) => setMonth(e.target.value)} className={fieldCls}><option value="all">All months</option>{months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}</select>
          <div className="flex gap-2">
            {(["all", "in", "out"] as const).map((k) => <NeuButton key={k} active={type === k} aria-pressed={type === k} onClick={() => setType(k)} className="flex-1 px-2">{k === "all" ? "All" : k === "in" ? "Income" : "Expenses"}</NeuButton>)}
          </div>
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-3"><select aria-label="Filter account" value={account} onChange={(e) => setAccount(e.target.value)} className={fieldCls + " max-w-xs"}><option value="all">All accounts</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>{filtered && <NeuButton onClick={() => { setQ(""); setCat("all"); setType("all"); setMonth("all"); setAccount("all"); }}><X className="h-3.5 w-3.5" />Clear filters</NeuButton>}</div>
        <TxList txs={list} onDelete={del} onEdit={(tx) => { setEditing(tx); setAdding(true); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
      </Panel>
    </>
  );
}
