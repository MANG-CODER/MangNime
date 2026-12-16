"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import AuthGlassShell, { GoogleIcon } from "@/components/auth/AuthGlassShell";

function sanitizeNextPath(next) {
  if (!next || typeof next !== "string") return "/profile";
  if (!next.startsWith("/") || next.startsWith("//")) return "/profile";
  return next;
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"));

  const supabaseRef = useRef(null);
  if (!supabaseRef.current) supabaseRef.current = createClient();
  const supabase = supabaseRef.current;

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    document.title = "Daftar Akun - MangNime";
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (password.length < 6) {
      setErrorMsg("Kata sandi minimal 6 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setLoading(true);
    const trimmedEmail = email.trim();
    const displayName = fullName.trim() || trimmedEmail.split("@")[0];

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        data: { full_name: displayName },
        emailRedirectTo:
          typeof window !== "undefined"
            ? `${window.location.origin}/callback?next=${encodeURIComponent(nextPath)}`
            : undefined,
      },
    });

    if (error) {
      setErrorMsg(error.message || "Gagal membuat akun. Coba lagi.");
      setLoading(false);
      return;
    }

    if (data?.session) {
      router.push(nextPath);
      router.refresh();
      return;
    }

    setSuccessMsg(
      "Pendaftaran berhasil! Cek kotak masuk email kamu untuk konfirmasi akun sebelum masuk.",
    );
    setLoading(false);
  };

  const handleGoogleRegister = async () => {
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
      mode="register"
      nextPath={nextPath}
      badgeText="MANGNIME // JOIN"
      noteTitle="Satu Akun untuk Komunitas"
      noteBody="Atur avatar dan nama tampilanmu, tinggalkan ulasan di forum diskusi anime & komik, dan nikmati pengalaman baca yang rapi."
    >
      <div className="space-y-5">
        <header className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight leading-tight">
            Buat akun{" "}
            <span className="font-serif italic font-normal text-accent">
              baru
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Gratis untuk berkomentar dan mengatur profil pribadimu.
          </p>
        </header>

        {successMsg ? (
          <div className="space-y-4 py-2">
            <div className="px-4 py-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold leading-relaxed">
              {successMsg}
            </div>
            <Link
              href="/login"
              className="w-full h-11 inline-flex items-center justify-center rounded-full bg-accent text-accent-ink text-xs sm:text-sm font-bold shadow-vogue-blush"
            >
              Ke Halaman Masuk
            </Link>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-3">
              {/* Nama Tampilan */}
              <div className="relative">
                <label htmlFor="reg-name" className="sr-only">
                  Nama Tampilan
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
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                <input
                  id="reg-name"
                  type="text"
                  required
                  maxLength={40}
                  disabled={isBusy}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama panggilanmu"
                  className="w-full h-11 pl-11 pr-4 rounded-full bg-white/75 dark:bg-white/[0.07] border border-black/[0.06] dark:border-white/[0.08] focus:bg-white dark:focus:bg-white/[0.11] focus:border-accent/65 text-xs sm:text-sm text-ink placeholder:text-muted outline-none transition-all disabled:opacity-60"
                />
              </div>

              {/* Email */}
              <div className="relative">
                <label htmlFor="reg-email" className="sr-only">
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
                  id="reg-email"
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

              {/* Password Pair */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <label htmlFor="reg-pass" className="sr-only">
                    Kata Sandi
                  </label>
                  <input
                    id="reg-pass"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    disabled={isBusy}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Kata sandi (6+)"
                    className="w-full h-11 px-4 rounded-full bg-white/75 dark:bg-white/[0.07] border border-black/[0.06] dark:border-white/[0.08] focus:bg-white dark:focus:bg-white/[0.11] focus:border-accent/65 text-xs sm:text-sm text-ink placeholder:text-muted outline-none transition-all disabled:opacity-60"
                  />
                </div>

                <div className="relative">
                  <label htmlFor="reg-confirm" className="sr-only">
                    Ulangi Kata Sandi
                  </label>
                  <input
                    id="reg-confirm"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    disabled={isBusy}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi sandi"
                    className="w-full h-11 pl-4 pr-14 rounded-full bg-white/75 dark:bg-white/[0.07] border border-black/[0.06] dark:border-white/[0.08] focus:bg-white dark:focus:bg-white/[0.11] focus:border-accent/65 text-xs sm:text-sm text-ink placeholder:text-muted outline-none transition-all disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-1 text-[10px] font-bold text-muted hover:text-accent transition-colors"
                  >
                    {showPassword ? "Tutup" : "Lihat"}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div className="px-4 py-2.5 rounded-2xl bg-accent/15 border border-accent/35 text-accent text-xs font-bold">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="w-full h-11 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs sm:text-sm font-bold shadow-vogue-blush active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {loading ? "Mendaftar..." : "Daftar Sekarang"}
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
              onClick={handleGoogleRegister}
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
                  : "Daftar dengan Google"}
              </span>
            </button>
          </>
        )}
      </div>
    </AuthGlassShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100dvh-68px)] flex items-center justify-center px-4">
          <div className="w-full max-w-[900px] h-[540px] rounded-[32px] bg-surface border border-subtle animate-pulse" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
