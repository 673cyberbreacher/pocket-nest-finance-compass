import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Bell, LayoutDashboard, List, PiggyBank, Target, Repeat, BarChart3, FileText, Landmark, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { financeQuery, useFinance } from "@/lib/data";
import { notifications } from "@/lib/finance";
import { ThemeToggle } from "@/components/neu";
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
        <span className="px-3 pb-6 pt-2 font-display text-xl font-bold">Ledgerly</span>
        <nav className="flex flex-1 flex-col gap-2">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-all hover:text-foreground"
              activeProps={{ className: "neu-inset !text-primary" }}>
              <n.icon className="h-4 w-4" />{n.label}
            </Link>
          ))}
        </nav>
        <button onClick={signOut} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground hover:text-expense">
          <LogOut className="h-4 w-4" />Sign out
        </button>
      </aside>
      <div className="min-w-0 flex-1 pb-24 md:pb-0">
        <div className="mb-6 flex items-center justify-end gap-3">
          <span className="mr-auto font-display text-lg font-bold md:hidden">Money Junction</span>
          <Notifications />
          <ThemeToggle />
          <button onClick={signOut} aria-label="Sign out" className="neu-sm grid h-10 w-10 place-items-center rounded-xl md:hidden"><LogOut className="h-4 w-4" /></button>
        </div>
        <Outlet />
      </div>
      <nav className="neu fixed inset-x-3 bottom-3 z-40 flex justify-between overflow-x-auto p-2 md:hidden">
        {nav.map((n) => (
          <Link key={n.to} to={n.to} aria-label={n.label} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-muted-foreground" activeProps={{ className: "neu-inset !text-primary" }}>
            <n.icon className="h-4 w-4" />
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
      <button onClick={() => setOpen(!open)} aria-label="Notifications" className="neu-sm relative grid h-10 w-10 place-items-center rounded-xl hover:text-primary">
        <Bell className="h-4 w-4" />
        {items.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-expense px-1 text-[10px] font-bold text-primary-foreground">{items.length}</span>}
      </button>
      {open && (
        <div className="neu animate-rise absolute right-0 z-50 mt-3 w-80 p-3">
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
