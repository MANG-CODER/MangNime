"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import AuthGlassShell from "@/components/auth/AuthGlassShell";

export default function ForgotPasswordPage() {
  const supabaseRef = useRef(null);
  if (!supabaseRef.current) supabaseRef.current = createClient();
  const supabase = supabaseRef.current;

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    document.title = "Lupa Kata Sandi - MangNime";
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo:
        typeof window !== "undefined"
          ? `${window.location.origin}/callback?type=recovery&next=/reset-password`
          : undefined,
    });

    if (error) {
      setErrorMsg(error.message || "Gagal mengirim tautan pemulihan.");
      setLoading(false);
      return;
    }

    setSent(true);
    setLoading(false);
  };

  return (
    <AuthGlassShell
      mode="login"
      badgeText="MANGNIME // RECOVERY"
      noteTitle="Pulihkan Akses Akunmu"
      noteBody="Kami akan mengirim tautan aman ke email terdaftar agar kamu bisa mengatur ulang kata sandi tanpa kehilangan profil."
    >
      <div className="space-y-5">
        <header className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight leading-tight">
            Lupa{" "}
            <span className="font-serif italic font-normal text-accent">
              kata sandi?
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Masukkan email terdaftar untuk menerima tautan atur ulang sandi.
          </p>
        </header>

        {sent ? (
          <div className="space-y-4 py-1">
            <div className="px-4 py-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold leading-relaxed">
              Tautan pemulihan sudah dikirim ke{" "}
              <span className="underline">{email}</span>. Periksa folder inbox
              atau spam kamu.
            </div>
            <Link
              href="/login"
              className="w-full h-11 inline-flex items-center justify-center rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs sm:text-sm font-bold shadow-vogue-blush active:scale-[0.98] transition-all"
            >
              Kembali ke Masuk
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="relative">
              <label htmlFor="forgot-email" className="sr-only">
                Email Terdaftar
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
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                disabled={loading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Alamat email terdaftar"
                className="w-full h-11 pl-11 pr-4 rounded-full bg-white/75 dark:bg-white/[0.07] border border-black/[0.06] dark:border-white/[0.08] focus:bg-white dark:focus:bg-white/[0.11] focus:border-accent/65 text-xs sm:text-sm text-ink placeholder:text-muted outline-none transition-all disabled:opacity-60"
              />
            </div>

            {errorMsg && (
              <div className="px-4 py-2.5 rounded-2xl bg-accent/15 border border-accent/35 text-accent text-xs font-bold">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs sm:text-sm font-bold shadow-vogue-blush active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loading ? "Mengirim..." : "Kirim Tautan Pemulihan"}
            </button>
          </form>
        )}

        <p className="text-center text-xs text-muted pt-1">
          Ingat kata sandimu?{" "}
          <Link href="/login" className="font-bold text-accent hover:underline">
            Kembali masuk
          </Link>
        </p>
      </div>
    </AuthGlassShell>
  );
}
