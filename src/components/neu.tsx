import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export function Panel({ className, children, delay = 0 }: { className?: string; children: ReactNode; delay?: number | undefined }) {
  return (
    <section className={cn("neu animate-rise p-5", className)} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </section>
  );
}

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, tone, delay }: { label: string; value: string; tone?: "income" | "expense"; delay?: number | undefined }) {
  return (
    <Panel delay={delay}>
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={cn("mt-2 font-display text-2xl font-semibold", tone === "income" && "text-income", tone === "expense" && "text-expense")}>{value}</p>
    </Panel>
  );
}

export function NeuButton({ className, active, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      {...p}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all active:neu-inset disabled:opacity-50",
        active ? "neu-inset text-primary" : "neu-sm hover:text-primary",
        className,
      )}
    />
  );
}

export const fieldCls = "neu-inset w-full rounded-xl px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40";

export function Bar({ pct, tone }: { pct: number; tone?: "danger" | "warning" | undefined }) {
  return (
    <div className="neu-inset h-3 overflow-hidden rounded-full">
      <div
        className={cn("h-full rounded-full transition-all duration-700", tone === "danger" ? "bg-expense" : tone === "warning" ? "bg-warning" : "bg-primary")}
        style={{ width: `${Math.min(100, pct * 100)}%` }}
      />
    </div>
  );
}

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };
  return (
    <button onClick={toggle} aria-label="Toggle theme" className="neu-sm grid h-10 w-10 place-items-center rounded-xl hover:text-primary">
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
