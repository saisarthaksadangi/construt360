"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { demoAccounts } from "@/shared/demo-accounts";

type ApiResult = { success: boolean; data?: { mfaRequired?: boolean; roles?: Array<{ roleSlug: string }> }; error?: { message?: string } };
type DemoLogin = { accounts: typeof demoAccounts };

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfa, setMfa] = useState("");
  const [needsMfa, setNeedsMfa] = useState(false);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [demo, setDemo] = useState<DemoLogin | null>(null);

  useEffect(() => {
    fetch("/api/v1/auth/demo-accounts", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() : null)
      .then((result) => { if (result?.success && result.data?.accounts) setDemo(result.data); })
      .catch(() => undefined);
  }, []);

  async function authenticate(loginEmail: string, loginPassword: string, mfaCode?: string) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword, ...(mfaCode ? { mfaCode } : {}) }),
      });
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.success) throw new Error(result.error?.message || "Unable to sign in with those credentials.");
      if (result.data?.mfaRequired) {
        setEmail(loginEmail);
        setPassword(loginPassword);
        setNeedsMfa(true);
        return;
      }
      await finishSignIn();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function finishSignIn() {
    const profileResponse = await fetch("/api/v1/auth/me", { cache: "no-store" });
    const profile = await profileResponse.json() as ApiResult;
    if (!profile.success || !profile.data?.roles) throw new Error("Sign-in completed, but your account profile could not be loaded.");
    const roles = profile.data.roles.map((role) => role.roleSlug);
    let target = "/app/dashboard";
    if (roles.includes("super_admin")) target = "/super-admin/dashboard";
    else if (roles.some((role) => ["employee", "labourer"].includes(role))) target = "/employee/dashboard";
    else if (roles.includes("contractor")) target = "/contractor/dashboard";
    else if (roles.includes("client")) target = "/client/dashboard";
    const requested = params.get("next");
    if (requested?.startsWith(target.split("/")[1] ? `/${target.split("/")[1]}/` : "/app/")) target = requested;
    router.replace(target);
    router.refresh();
  }

  async function quickDemoLogin(loginEmail: string) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/v1/auth/demo-login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: loginEmail }) });
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.success) throw new Error(result.error?.message || "Quick demo sign-in is unavailable.");
      await finishSignIn();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Demo sign-in failed.");
    } finally {
      setLoading(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void authenticate(email, password, needsMfa ? mfa : undefined);
  }

  return <main className="grid min-h-screen lg:grid-cols-[1fr_.9fr]">
    <aside className="relative hidden overflow-hidden bg-graphite text-ivory lg:block"><img src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1800&q=85" alt="Construction crew working on a commercial building site" className="absolute inset-0 h-full w-full object-cover opacity-40"/><div className="absolute inset-0 bg-gradient-to-t from-graphite via-graphite/50 to-graphite/10"/><div className="relative flex h-full flex-col justify-between p-12 xl:p-16"><Logo/><div className="max-w-xl pb-8"><p className="text-xs font-semibold uppercase tracking-[.22em] text-accent">Construction operations, connected</p><h1 className="mt-5 font-display text-5xl leading-[1.08]">Build with a clearer view of every site.</h1><p className="mt-5 max-w-md text-sm leading-6 text-ivory/75">One operational workspace for project delivery, people, materials and financial control.</p></div><p className="text-xs text-ivory/50">Secure workspace sign in</p></div></aside>
    <section className="flex items-center justify-center px-5 py-10 sm:px-10"><div className="w-full max-w-md"><div className="mb-10 lg:hidden"><Logo/></div><p className="text-xs font-semibold uppercase tracking-[.16em] text-olive">Welcome back</p><h2 className="mt-2 text-3xl font-semibold">Sign in to your workspace</h2><p className="mt-2 text-sm text-muted">Use the work email and password provided by your organization.</p>
      <form onSubmit={submit} className="mt-8 space-y-5">{error&&<div role="alert" className="rounded border border-danger/30 bg-danger-bg p-3 text-sm text-danger">{error}</div>}<label className="block text-sm font-medium">Work email<div className="mt-1.5 flex h-12 items-center gap-3 rounded border border-line bg-panel px-3 focus-within:border-accent"><Mail size={17} className="text-muted"/><input required type="email" autoComplete="username" value={email} onChange={event=>setEmail(event.target.value)} placeholder="name@company.com" className="h-full w-full bg-transparent outline-none placeholder:text-muted/70"/></div></label><label className="block text-sm font-medium">Password<div className="mt-1.5 flex h-12 items-center gap-3 rounded border border-line bg-panel px-3 focus-within:border-accent"><LockKeyhole size={17} className="text-muted"/><input required type={show?"text":"password"} autoComplete="current-password" value={password} onChange={event=>setPassword(event.target.value)} className="h-full min-w-0 flex-1 bg-transparent outline-none"/><button type="button" onClick={()=>setShow(!show)} aria-label={show?"Hide password":"Show password"} className="p-2 text-muted hover:text-ink">{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>{needsMfa&&<label className="block text-sm font-medium">Authenticator code<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={mfa} onChange={event=>setMfa(event.target.value.replace(/\D/g,"").slice(0,6))} className="mt-1.5 h-12 w-full rounded border border-line bg-panel px-3 tracking-[.35em] outline-none focus:border-accent"/></label>}<div className="flex justify-end"><Link href="/forgot-password" className="text-sm font-medium text-olive underline-offset-4 hover:underline">Forgot password?</Link></div><button disabled={loading} className="h-12 w-full rounded bg-graphite px-4 text-sm font-semibold text-ivory transition hover:bg-graphite/90 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60">{loading?(needsMfa?"Verifying…":"Signing in…"):needsMfa?"Verify and sign in":"Sign in"}</button></form>
      {demo&&<section className="mt-7 border-t border-line pt-5" aria-label="Demo accounts"><div className="flex items-baseline justify-between"><h3 className="text-sm font-semibold">Explore demo accounts</h3><span className="text-[10px] uppercase tracking-wider text-olive">Read only</span></div><p className="mt-1 text-xs leading-5 text-muted">Quick sign-in uses the normal session flow and limits demo accounts to read-only access.</p><div className="mt-3 max-h-64 space-y-1 overflow-y-auto pr-1">{demo.accounts.map(account=><button key={account.email} type="button" disabled={loading} onClick={()=>void quickDemoLogin(account.email)} className="flex w-full items-start justify-between gap-3 border border-line bg-panel px-3 py-2.5 text-left transition hover:bg-sage/50 disabled:opacity-60"><span className="min-w-0"><span className="block text-xs font-semibold">{account.role}</span><span className="block truncate text-[11px] text-muted">{account.email}</span><span className="mt-0.5 block text-[11px] leading-4 text-muted">{account.description}</span></span><span className="shrink-0 pt-0.5 text-[10px] font-semibold text-olive">Quick login</span></button>)}</div></section>}
      <div className="mt-6 border-t border-line pt-5 text-xs leading-5 text-muted">Demo sign-in is available only when an isolated demo environment is explicitly enabled.</div><Link href="/" className="mt-6 inline-flex text-sm font-medium text-olive hover:underline">← Back to CONSTRUCT360</Link></div></section>
  </main>;
}
