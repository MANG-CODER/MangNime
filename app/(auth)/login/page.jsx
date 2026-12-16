"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import AuthGlassShell, { GoogleIcon } from "@/components/auth/AuthGlassShell";

function sanitizeNextPath(next) {
  if (!next || typeof next !== "string") return "/";
  if (!next.startsWith("/") || next.startsWith("//")) return "/";
  return next;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"));
  const authError = searchParams.get("error");

  const supabaseRef = useRef(null);
  if (!supabaseRef.current) supabaseRef.current = createClient();
  const supabase = supabaseRef.current;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    document.title = "Masuk - MangNime";
    try {
      const savedEmail = localStorage.getItem("mangnime_last_email");
      if (savedEmail) setEmail(savedEmail);
    } catch {}
  }, []);

  useEffect(() => {
    if (authError === "auth_failed") {
      setErrorMsg(
        "Autentikasi Google gagal atau dibatalkan. Silakan coba lagi.",
      );
    }
  }, [authError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    const trimmedEmail = email.trim();
    const { error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });

    if (error) {
      setErrorMsg(
        error.message === "Invalid login credentials"
          ? "Email atau kata sandi salah."
          : error.message || "Gagal masuk. Coba lagi.",
      );
      setLoading(false);
      return;
    }

    try {
      if (rememberMe) localStorage.setItem("mangnime_last_email", trimmedEmail);
      else localStorage.removeItem("mangnime_last_email");
    } catch {}

    router.push(nextPath);
    router.refresh();
  };

  const handleGoogleLogin = async () => {
    setErrorMsg("");
    setGoogleLoading(true);

    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const redirectTo = `${origin}/callback?next=${encodeURIComponent(nextPath)}`;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        queryParams: {
          prompt: "select_account",
        },
      },
    });

    if (error) {
      setErrorMsg(error.message || "Gagal menghubungkan ke Google. Coba lagi.");
      setGoogleLoading(false);
    }
  };

  const isBusy = loading || googleLoading;

  return (
    <AuthGlassShell
      mode="login"
      nextPath={nextPath}
      badgeText="MANGNIME // MEMBER"
      noteTitle="Lanjutkan Tontonan & Diskusi"
      noteBody="Masuk untuk ikut berkomentar di tiap episode maupun chapter, beri reaksi, dan atur tampilan profilmu di MangNime."
    >
      <div className="space-y-5">
        <header className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight leading-tight">
            Selamat{" "}
            <span className="font-serif italic font-normal text-accent">
              datang
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Masuk untuk lanjut berdiskusi di MangNime.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Email Frosted Pill */}
          <div className="relative">
            <label htmlFor="login-email" className="sr-only">
              Email
            </label>
            <svg
              className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.9}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              disabled={isBusy}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Alamat email"
              className="w-full h-11 pl-11 pr-4 rounded-full bg-white/75 dark:bg-white/[0.07] border border-black/[0.06] dark:border-white/[0.08] focus:bg-white dark:focus:bg-white/[0.11] focus:border-accent/65 text-xs sm:text-sm text-ink placeholder:text-muted outline-none transition-all disabled:opacity-60"
            />
          </div>

          {/* Password Frosted Pill */}
          <div className="relative">
            <label htmlFor="login-password" className="sr-only">
              Kata Sandi
            </label>
            <svg
              className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.9}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              disabled={isBusy}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kata sandi"
              className="w-full h-11 pl-11 pr-16 rounded-full bg-white/75 dark:bg-white/[0.07] border border-black/[0.06] dark:border-white/[0.08] focus:bg-white dark:focus:bg-white/[0.11] focus:border-accent/65 text-xs sm:text-sm text-ink placeholder:text-muted outline-none transition-all disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 px-2 py-1 text-[11px] font-bold text-muted hover:text-accent transition-colors"
            >
              {showPassword ? "Tutup" : "Lihat"}
            </button>
          </div>

          {/* Remember Me + Forgot Password */}
          <div className="flex items-center justify-between gap-2 px-1.5 pt-0.5 text-xs">
            <label className="group inline-flex items-center gap-2 cursor-pointer select-none text-muted hover:text-ink transition-colors">
              <span className="relative flex items-center justify-center">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="peer sr-only"
                />
                <span className="w-4 h-4 rounded-[6px] border border-black/15 dark:border-white/20 bg-white/75 dark:bg-white/[0.07] peer-checked:bg-accent peer-checked:border-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/50 flex items-center justify-center transition-all duration-200 group-active:scale-90">
                  <svg
                    className={`w-2.5 h-2.5 text-accent-ink transition-all duration-200 ${
                      rememberMe
                        ? "opacity-100 scale-100"
                        : "opacity-0 scale-50"
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3.2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </span>
              </span>
              <span className="font-medium">Ingat email</span>
            </label>

            <Link
              href="/forgot-password"
              className="font-bold text-accent hover:underline"
            >
              Lupa sandi?
            </Link>
          </div>

          {errorMsg && (
            <div className="px-4 py-2.5 rounded-2xl bg-accent/15 border border-accent/35 text-accent text-xs font-bold">
              {errorMsg}
            </div>
          )}

          {/* Primary Pill CTA */}
          <button
            type="submit"
            disabled={isBusy}
            className="w-full h-11 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs sm:text-sm font-bold shadow-vogue-blush active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <span className="flex-1 h-px bg-black/[0.08] dark:bg-white/[0.09]" />
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted shrink-0">
            atau
          </span>
          <span className="flex-1 h-px bg-black/[0.08] dark:bg-white/[0.09]" />
        </div>

        {/* Google OAuth Frosted Pill */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isBusy}
          className="w-full h-11 px-4 rounded-full bg-white/80 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.13] border border-black/[0.06] dark:border-white/[0.10] text-ink text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2.5 active:scale-[0.98] transition-all disabled:opacity-50"
        >
          {googleLoading ? (
            <span className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin shrink-0" />
          ) : (
            <GoogleIcon />
          )}
          <span>
            {googleLoading
              ? "Menghubungkan ke Google..."
              : "Lanjutkan dengan Google"}
          </span>
        </button>
      </div>
    </AuthGlassShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100dvh-68px)] flex items-center justify-center px-4">
          <div className="w-full max-w-[900px] h-[540px] rounded-[32px] bg-surface border border-subtle animate-pulse" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
