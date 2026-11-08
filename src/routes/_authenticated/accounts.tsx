import { createFileRoute } from "@tanstack/react-router";
import { Landmark, CreditCard, Smartphone, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uid, useFinance, useRefresh } from "@/lib/data";
import { money } from "@/lib/finance";
import { INTEGRATIONS } from "@/lib/integrations";
import { NeuButton, PageHeader, Panel, fieldCls } from "@/components/neu";

export const Route = createFileRoute("/_authenticated/accounts")({
  head: () => ({ meta: [{ title: "Linked accounts — Money Point" }, { name: "description", content: "Manage your bank, card and UPI accounts and balances." }, { property: "og:title", content: "Linked accounts — Money Point" }, { property: "og:description", content: "Manage your bank, card and UPI accounts and balances." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Accounts,
});

const icons = { bank: Landmark, card: CreditCard, upi: Smartphone } as Record<string, typeof Landmark>;

function Accounts() {
  const { accounts } = useFinance();
  const refresh = useRefresh();
  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const { error } = await supabase.from("accounts").insert({
      user_id: await uid(), name: String(f.get("name")), kind: String(f.get("kind")),
      provider: String(f.get("provider")) || "Manual", balance: Number(f.get("balance")) || 0,
    });
    if (error) { toast.error(error.message); return; }
    form.reset(); refresh();
  }
  async function setBalance(id: string, balance: number) {
    const { error } = await supabase.from("accounts").update({ balance }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Balance updated"); refresh(); }
  }
  async function del(id: string) { await supabase.from("accounts").delete().eq("id", id); refresh(); }
  return (
    <>
      <PageHeader title="Accounts" sub="Add your accounts and keep balances up to date" />
      <Panel className="mb-6">
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-5">
          <input name="name" required placeholder="Account name" className={fieldCls + " sm:col-span-2"} />
          <select name="kind" className={fieldCls}><option value="bank">Bank</option><option value="card">Card</option><option value="upi">UPI</option></select>
          <input name="provider" placeholder="Bank / app" className={fieldCls} />
          <input name="balance" type="number" step="0.01" placeholder="Balance (0)" className={fieldCls} />
          <NeuButton className="text-primary sm:col-span-5">Add account</NeuButton>
        </form>
      </Panel>
      {accounts.length === 0 && <p className="mb-6 text-sm text-muted-foreground">No accounts yet.</p>}
      <div className="grid gap-5 md:grid-cols-3">
        {accounts.map((a, i) => {
          const Icon = icons[a.kind] ?? Landmark;
          return (
            <Panel key={a.id} delay={i * 60}>
              <div className="flex items-center gap-3">
                <div className="neu-inset grid h-11 w-11 place-items-center rounded-xl text-primary"><Icon className="h-5 w-5" /></div>
                <div className="min-w-0"><p className="truncate font-semibold">{a.name}</p><p className="text-xs text-muted-foreground">{a.provider}</p></div>
              </div>
              <p className="mt-4 font-display text-xl font-semibold">{money(a.balance)}</p>
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); setBalance(a.id, Number(new FormData(e.currentTarget).get("bal")) || 0); }}>
                <input name="bal" type="number" step="0.01" defaultValue={a.balance} aria-label="Balance" className={fieldCls} />
                <NeuButton className="text-primary">Save</NeuButton>
              </form>
              <button onClick={() => del(a.id)} className="mt-3 text-xs text-muted-foreground hover:text-expense">Remove account</button>
            </Panel>
          );
        })}
      </div>

      <h2 className="mb-2 mt-10 text-xl font-semibold">Automatic sync</h2>
      <p className="mb-5 max-w-2xl text-sm text-muted-foreground">
        Automatic import is not active yet. Each provider below needs its own API credentials and an approved account with that provider before transactions can flow in. Until then, add entries manually on the Transactions page.
      </p>
      <div className="grid gap-5 md:grid-cols-2">
        {INTEGRATIONS.map((p) => (
          <Panel key={p.id}>
            <div className="flex items-start justify-between gap-3">
              <div><h3 className="font-semibold">{p.name}</h3><p className="text-sm text-muted-foreground">{p.covers}</p></div>
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-warning/15 px-2.5 py-1 text-xs font-semibold text-warning"><KeyRound className="h-3 w-3" />Needs credentials</span>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">Required: {p.credentials.join(", ")}</p>
            <a href={p.docs} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-primary">Provider docs →</a>
          </Panel>
        ))}
      </div>
    </>
  );
}
