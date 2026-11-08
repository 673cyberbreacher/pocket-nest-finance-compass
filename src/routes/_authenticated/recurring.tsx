import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uid, useFinance, useRefresh } from "@/lib/data";
import { CATEGORIES, money } from "@/lib/finance";
import { NeuButton, PageHeader, Panel, fieldCls } from "@/components/neu";

export const Route = createFileRoute("/_authenticated/recurring")({
  head: () => ({ meta: [{ title: "Recurring payments — Money Point" }, { name: "description", content: "Keep track of recurring bills, subscriptions and upcoming payments." }, { property: "og:title", content: "Recurring payments — Money Point" }, { property: "og:description", content: "Keep track of recurring bills, subscriptions and upcoming payments." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Recurring,
});

function Recurring() {
  const { recurring } = useFinance();
  const refresh = useRefresh();
  const monthly = recurring.reduce((s, r) => s + (r.cadence === "yearly" ? r.amount / 12 : r.amount), 0);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.from("recurring").insert({
      user_id: await uid(), name: String(f.get("name")), amount: Number(f.get("amount")),
      category: String(f.get("category")), cadence: String(f.get("cadence")), next_date: String(f.get("next")),
    });
    if (error) { toast.error(error.message); return; }
    e.currentTarget.reset(); refresh();
  }
  async function del(id: string) { await supabase.from("recurring").delete().eq("id", id); refresh(); }

  return (
    <>
      <PageHeader title="Recurring payments" sub={`≈ ${money(monthly)} per month`} />
      <Panel className="mb-6">
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-6">
          <input name="name" required placeholder="Name" className={fieldCls + " sm:col-span-2"} />
          <input name="amount" type="number" min="1" required placeholder="Amount" className={fieldCls} />
          <select name="category" defaultValue="Bills" className={fieldCls}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <select name="cadence" className={fieldCls}><option>monthly</option><option>weekly</option><option>yearly</option></select>
          <input name="next" type="date" required className={fieldCls} />
          <NeuButton className="text-primary sm:col-span-6">Add recurring payment</NeuButton>
        </form>
      </Panel>
      <Panel>
        <ul className="divide-y divide-border">
          {recurring.map((r) => {
            const days = Math.ceil((new Date(r.next_date + "T00:00:00").getTime() - Date.now()) / 86400000);
            return (
              <li key={r.id} className="flex items-center gap-4 py-3">
                <div className="neu-inset grid h-12 w-12 shrink-0 place-items-center rounded-xl text-center text-[10px] font-semibold leading-tight text-primary">{days <= 0 ? "today" : `${days}d`}</div>
                <div className="flex-1"><p className="font-semibold">{r.name}</p><p className="text-xs capitalize text-muted-foreground">{r.category} · {r.cadence} · next {r.next_date}</p></div>
                <span className="font-display font-semibold">{money(r.amount)}</span>
                <button onClick={() => del(r.id)} className="text-xs text-muted-foreground hover:text-expense">Remove</button>
              </li>
            );
          })}
        </ul>
      </Panel>
    </>
  );
}
