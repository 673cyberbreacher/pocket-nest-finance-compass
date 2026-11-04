import { money, type Tx } from "@/lib/finance";
import { cn } from "@/lib/utils";

export function TxList({ txs, onDelete }: { txs: Tx[]; onDelete?: (id: string) => void }) {
  if (!txs.length) return <p className="py-8 text-center text-sm text-muted-foreground">No transactions match.</p>;
  return (
    <ul className="divide-y divide-border">
      {txs.map((t) => (
        <li key={t.id} className="group flex items-center gap-3 py-3">
          <div className="neu-inset grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display text-sm font-bold text-primary">{t.description[0]}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{t.description}</p>
            <p className="text-xs text-muted-foreground">{t.category} · {new Date(t.occurred_at + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}{t.source === "demo" && " · demo"}</p>
          </div>
          <span className={cn("font-display text-sm font-semibold", t.amount > 0 ? "text-income" : "text-foreground")}>{t.amount > 0 ? "+" : ""}{money(t.amount)}</span>
          {onDelete && <button onClick={() => onDelete(t.id)} className="text-xs text-muted-foreground opacity-0 transition-opacity hover:text-expense group-hover:opacity-100">Delete</button>}
        </li>
      ))}
    </ul>
  );
}
