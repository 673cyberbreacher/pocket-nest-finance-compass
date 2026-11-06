import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { PieChart, Target, Repeat, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Panel, ThemeToggle } from "@/components/neu";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "Money Point — Calm, clear personal finance" },
      { name: "description", content: "Income, expenses, budgets, savings goals and monthly reports in one soft, focused dashboard." },
      { property: "og:title", content: "Money Point — Calm, clear personal finance" },
      { property: "og:description", content: "Income, expenses, budgets, savings goals and monthly reports in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: PieChart, t: "Spending analytics", d: "Auto-categorised transactions and interactive charts." },
  { icon: Target, t: "Budgets & goals", d: "Monthly limits with alerts, and savings goals that track progress." },
  { icon: Repeat, t: "Recurring payments", d: "See every subscription and bill before it hits." },
  { icon: ShieldCheck, t: "Private by design", d: "Your data is visible only to your account." },
];

function Landing() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <header className="flex items-center justify-between">
        <span className="font-display text-xl font-bold">Money Point</span>
        <ThemeToggle />
      </header>
      <section className="py-20 text-center animate-rise">
        <h1 className="mx-auto max-w-2xl text-4xl font-bold md:text-6xl">Money, softly in focus.</h1>
        <p className="mx-auto mt-5 max-w-lg text-muted-foreground">
          One calm place for income, spending, budgets and goals. Starts with realistic sample data so you can explore right away.
        </p>
        <Link to="/auth" className="neu mt-10 inline-block rounded-2xl px-8 py-4 font-semibold text-primary transition-transform hover:scale-[1.03]">
          Get started
        </Link>
      </section>
      <div className="grid gap-6 sm:grid-cols-2">
        {features.map((f, i) => (
          <Panel key={f.t} delay={i * 80} className="flex gap-4">
            <div className="neu-inset grid h-12 w-12 shrink-0 place-items-center rounded-xl text-primary"><f.icon className="h-5 w-5" /></div>
            <div><h3 className="font-semibold">{f.t}</h3><p className="mt-1 text-sm text-muted-foreground">{f.d}</p></div>
          </Panel>
        ))}
      </div>
    </main>
  );
}
