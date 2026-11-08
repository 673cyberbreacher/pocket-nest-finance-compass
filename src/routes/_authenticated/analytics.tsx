import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useFinance } from "@/lib/data";
import { byCategory, byMonth, money, monthLabel } from "@/lib/finance";
import { NeuButton, PageHeader, Panel } from "@/components/neu";
import { CashflowChart, CategoryBars, CategoryDonut } from "@/components/charts";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({ meta: [{ title: "Spending analytics — Money Point" }, { name: "description", content: "Explore your income, spending trends and category breakdowns." }, { property: "og:title", content: "Spending analytics — Money Point" }, { property: "og:description", content: "Explore your income, spending trends and category breakdowns." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Analytics,
});

function Analytics() {
  const { transactions } = useFinance();
  const months = byMonth(transactions);
  const [sel, setSel] = useState<string>("all");
  const scoped = sel === "all" ? transactions : transactions.filter((t) => t.occurred_at.startsWith(sel));
  const cats = byCategory(scoped);
  const avg = months.length ? months.reduce((s, m) => s + m.expense, 0) / months.length : 0;
  return (
    <>
      <PageHeader title="Analytics" sub={`Average monthly spend ${money(avg)}`}
        action={<div className="flex flex-wrap gap-2">
          <NeuButton active={sel === "all"} onClick={() => setSel("all")}>All</NeuButton>
          {months.map((m) => <NeuButton key={m.month} active={sel === m.month} onClick={() => setSel(m.month)}>{monthLabel(m.month)}</NeuButton>)}
        </div>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel className="lg:col-span-2"><h2 className="mb-4 font-semibold">Income vs expense</h2><CashflowChart data={months} height={300} /></Panel>
        <Panel><h2 className="mb-4 font-semibold">By category</h2><CategoryBars data={cats} /></Panel>
        <Panel><h2 className="mb-4 font-semibold">Share of spend</h2><CategoryDonut data={cats} height={300} /></Panel>
      </div>
    </>
  );
}
