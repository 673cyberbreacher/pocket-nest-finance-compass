import { money, type Tx } from "@/lib/finance";
import { cn } from "@/lib/utils";
import { Pencil, Trash2 } from "lucide-react";
import { NeuButton } from "@/components/neu";

export function TxList({ txs, onDelete, onEdit }: { txs: Tx[]; onDelete?: (id: string) => void; onEdit?: (tx: Tx) => void }) {
  if (!txs.length) return <p className="py-8 text-center text-sm text-muted-foreground">No transactions match.</p>;
  return (
    <ul className="divide-y divide-border">
      {txs.map((t) => (
        <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
          <div className="neu-inset grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display text-sm font-bold text-primary">{t.description[0]}</div>
          <div className="min-w-0 flex-1 basis-24">
            <p className="truncate text-sm font-semibold">{t.description}</p>
            <p className="text-xs text-muted-foreground">{t.category} · {new Date(t.occurred_at + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}{t.source === "demo" && " · demo"}</p>
          </div>
          <span className={cn("font-display text-sm font-semibold", t.amount > 0 ? "text-income" : "text-foreground")}>{t.amount > 0 ? "+" : ""}{money(t.amount)}</span>
          {(onEdit || onDelete) && <div className="ml-auto flex gap-2">
            {onEdit && <NeuButton onClick={() => onEdit(t)} aria-label={`Edit ${t.description}`} title="Edit transaction" className="h-9 w-9 p-0"><Pencil className="h-3.5 w-3.5" /></NeuButton>}
            {onDelete && <NeuButton onClick={() => onDelete(t.id)} aria-label={`Delete ${t.description}`} title="Delete transaction" className="h-9 w-9 p-0 text-expense"><Trash2 className="h-3.5 w-3.5" /></NeuButton>}
          </div>}
        </li>
      ))}
    </ul>
  );
}
