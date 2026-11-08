import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uid, useFinance, useRefresh } from "@/lib/data";
import { money } from "@/lib/finance";
import { Bar, NeuButton, PageHeader, Panel, fieldCls } from "@/components/neu";

export const Route = createFileRoute("/_authenticated/goals")({
  head: () => ({ meta: [{ title: "Savings goals — Money Point" }, { name: "description", content: "Track your savings targets, contributions and deadlines." }, { property: "og:title", content: "Savings goals — Money Point" }, { property: "og:description", content: "Track your savings targets, contributions and deadlines." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Goals,
});

function Goals() {
  const { goals } = useFinance();
  const refresh = useRefresh();

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.from("goals").insert({
      user_id: await uid(), name: String(f.get("name")), target: Number(f.get("target")), deadline: (f.get("deadline") as string) || null,
    });
    if (error) { toast.error(error.message); return; }
    e.currentTarget.reset(); refresh();
  }
  async function contribute(id: string, saved: number, add: number) {
    if (!add) return;
    await supabase.from("goals").update({ saved: saved + add }).eq("id", id); refresh();
  }
  async function del(id: string) { await supabase.from("goals").delete().eq("id", id); refresh(); }

  return (
    <>
      <PageHeader title="Savings goals" />
      <Panel className="mb-6">
        <form onSubmit={create} className="grid gap-3 sm:grid-cols-4">
          <input name="name" required placeholder="Goal name" className={fieldCls} />
          <input name="target" type="number" min="1" required placeholder="Target amount" className={fieldCls} />
          <input name="deadline" type="date" className={fieldCls} />
          <NeuButton className="text-primary">Add goal</NeuButton>
        </form>
      </Panel>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {goals.map((g, i) => (
          <Panel key={g.id} delay={i * 60}>
            <div className="flex justify-between"><h3 className="font-semibold">{g.name}</h3><button onClick={() => del(g.id)} className="text-xs text-muted-foreground hover:text-expense">Remove</button></div>
            <p className="mb-4 mt-1 text-xs text-muted-foreground">{g.deadline ? `By ${new Date(g.deadline).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}` : "No deadline"}</p>
            <p className="font-display text-2xl font-semibold">{money(g.saved)}<span className="text-sm font-normal text-muted-foreground"> / {money(g.target)}</span></p>
            <div className="my-4"><Bar pct={g.saved / g.target} /></div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = Number(new FormData(e.currentTarget).get("amt")); contribute(g.id, g.saved, v); e.currentTarget.reset(); }}>
              <input name="amt" type="number" placeholder="Add amount" className={fieldCls} />
              <NeuButton className="text-primary">Add</NeuButton>
            </form>
          </Panel>
        ))}
      </div>
    </>
  );
}
