import { createFileRoute } from "@tanstack/react-router";
import { Landmark, CreditCard, Smartphone, KeyRound } from "lucide-react";
import { useFinance } from "@/lib/data";
import { money } from "@/lib/finance";
import { INTEGRATIONS } from "@/lib/integrations";
import { PageHeader, Panel } from "@/components/neu";

export const Route = createFileRoute("/_authenticated/accounts")({
  head: () => ({ meta: [{ title: "Linked accounts — Ledgerly" }] }),
  component: Accounts,
});

const icons = { bank: Landmark, card: CreditCard, upi: Smartphone } as Record<string, typeof Landmark>;

function Accounts() {
  const { accounts } = useFinance();
  return (
    <>
      <PageHeader title="Accounts" sub="Your accounts and available sync integrations" />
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
              {a.is_demo && <span className="mt-3 inline-block rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">Demo account · not synced</span>}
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
