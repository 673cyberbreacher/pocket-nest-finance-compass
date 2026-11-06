import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { NeuButton, Panel, fieldCls } from "@/components/neu";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Money Point" },
      { name: "description", content: "Sign in or create your Money Point account." },
      { property: "og:title", content: "Sign in — Money Point" },
      { property: "og:description", content: "Sign in or create your Money Point account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});

function Auth() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")), password = String(f.get("password"));
    setBusy(true);
    const { data, error } = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    if (!data.session) { toast.success("Check your email to confirm your account."); return; }
    nav({ to: "/dashboard" });
  }

  async function google() {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) { toast.error(r.error.message); return; }
    if (!r.redirected) nav({ to: "/dashboard" });
  }

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <Panel className="w-full max-w-sm p-8">
        <h1 className="text-2xl font-semibold">{mode === "in" ? "Welcome back" : "Create account"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">New accounts start with sample data.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <input name="email" type="email" required placeholder="Email" className={fieldCls} />
          <input name="password" type="password" required minLength={6} placeholder="Password" className={fieldCls} />
          <NeuButton disabled={busy} className="w-full py-3 text-primary">{mode === "in" ? "Sign in" : "Sign up"}</NeuButton>
        </form>
        <NeuButton onClick={google} className="mt-4 w-full py-3">Continue with Google</NeuButton>
        <button onClick={() => setMode(mode === "in" ? "up" : "in")} className="mt-5 w-full text-sm text-muted-foreground hover:text-primary">
          {mode === "in" ? "No account? Sign up" : "Have an account? Sign in"}
        </button>
      </Panel>
    </main>
  );
}
