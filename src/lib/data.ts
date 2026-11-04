import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tx } from "./finance";

async function all() {
  const [a, t, b, g, r] = await Promise.all([
    supabase.from("accounts").select("*").order("created_at"),
    supabase.from("transactions").select("id,occurred_at,description,amount,category,source,account_id").order("occurred_at", { ascending: false }).limit(1000),
    supabase.from("budgets").select("*").order("category"),
    supabase.from("goals").select("*").order("deadline"),
    supabase.from("recurring").select("*").order("next_date"),
  ]);
  const err = a.error || t.error || b.error || g.error || r.error;
  if (err) throw err;
  const num = <T extends Record<string, unknown>>(rows: T[], keys: (keyof T)[]) =>
    rows.map((x) => { const y = { ...x }; for (const k of keys) (y as any)[k] = Number(x[k]); return y; });
  return {
    accounts: num(a.data!, ["balance"]),
    transactions: num(t.data!, ["amount"]) as Tx[],
    budgets: num(b.data!, ["monthly_limit"]),
    goals: num(g.data!, ["target", "saved"]),
    recurring: num(r.data!, ["amount"]),
  };
}

export const financeQuery = queryOptions({ queryKey: ["finance"], queryFn: all });
export const useFinance = () => useSuspenseQuery(financeQuery).data;
export function useRefresh() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["finance"] });
}

export async function uid() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Not signed in");
  return data.user.id;
}
