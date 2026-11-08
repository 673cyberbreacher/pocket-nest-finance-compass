import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Bell, LayoutDashboard, List, PiggyBank, Target, Repeat, BarChart3, FileText, Landmark, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { financeQuery, useFinance } from "@/lib/data";
import { notifications } from "@/lib/finance";
import { NeuButton, ThemeToggle } from "@/components/neu";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(financeQuery),
  component: Layout,
});

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transactions", label: "Transactions", icon: List },
  { to: "/budgets", label: "Budgets", icon: PiggyBank },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/recurring", label: "Recurring", icon: Repeat },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/reports", label: "Reports", icon: FileText },
  { to: "/accounts", label: "Accounts", icon: Landmark },
] as const;

function Layout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="mx-auto flex min-h-screen max-w-7xl gap-6 p-4 md:p-6">
      <aside className="neu sticky top-6 hidden h-[calc(100vh-3rem)] w-56 shrink-0 flex-col p-4 md:flex">
        <span className="px-3 pb-6 pt-2 font-display text-xl font-bold">Money Point</span>
        <nav className="flex flex-1 flex-col gap-2">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-all hover:text-foreground"
              activeProps={{ className: "neu-inset !text-primary" }}>
              <n.icon className="h-4 w-4" />{n.label}
            </Link>
          ))}
        </nav>
        <NeuButton onClick={signOut} className="justify-start text-muted-foreground hover:text-expense">
          <LogOut className="h-4 w-4" />Sign out
        </NeuButton>
      </aside>
      <div className="min-w-0 flex-1 pb-36 md:pb-0">
        <div className="mb-6 flex items-center justify-end gap-3">
          <span className="mr-auto font-display text-lg font-bold md:hidden">Money Point</span>
          <Notifications />
          <ThemeToggle />
          <NeuButton onClick={signOut} aria-label="Sign out" title="Sign out" className="h-10 w-10 p-0 md:hidden"><LogOut className="h-4 w-4" /></NeuButton>
        </div>
        <Outlet />
      </div>
      <nav aria-label="Main navigation" className="neu fixed inset-x-3 bottom-3 z-40 grid grid-cols-4 gap-1 p-2 md:hidden">
        {nav.map((n) => (
          <Link key={n.to} to={n.to} aria-label={n.label} className="flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-muted-foreground" activeProps={{ className: "neu-inset !text-primary", "aria-current": "page" }}>
            <n.icon className="h-4 w-4" />
            <span className="text-[10px] font-medium">{n.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

function Notifications() {
  const { transactions, budgets, recurring } = useFinance();
  const items = notifications(transactions, budgets, recurring);
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <NeuButton onClick={() => setOpen(!open)} aria-label="Notifications" title="Notifications" aria-expanded={open} className="relative h-10 w-10 p-0">
        <Bell className="h-4 w-4" />
        {items.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-expense px-1 text-[10px] font-bold text-primary-foreground">{items.length}</span>}
      </NeuButton>
      {open && (
        <div className="neu animate-rise absolute right-0 z-50 mt-3 max-h-96 w-72 max-w-[calc(100vw-7rem)] overflow-y-auto p-3">
          {items.length === 0 && <p className="p-3 text-sm text-muted-foreground">All clear.</p>}
          {items.map((n) => (
            <p key={n.id} className="flex gap-2 rounded-xl p-3 text-sm">
              <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.tone === "danger" ? "bg-expense" : n.tone === "warning" ? "bg-warning" : "bg-primary")} />
              {n.text}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
