"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import AuthGlassShell from "@/components/auth/AuthGlassShell";

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabaseRef = useRef(null);
  if (!supabaseRef.current) supabaseRef.current = createClient();
  const supabase = supabaseRef.current;

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    document.title = "Atur Ulang Kata Sandi - MangNime";
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (password.length < 6) {
      setErrorMsg("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setErrorMsg(
        error.message ||
          "Tautan pemulihan sudah kedaluwarsa atau tidak valid. Minta tautan baru.",
      );
      setLoading(false);
      return;
    }

    setDone(true);
    setLoading(false);
    setTimeout(() => {
      router.push("/profile");
      router.refresh();
    }, 1800);
  };

  return (
    <AuthGlassShell
      mode="login"
      badgeText="MANGNIME // SECURITY"
      noteTitle="Amankan Akunmu Kembali"
      noteBody="Gunakan kombinasi kata sandi baru minimal 6 karakter yang mudah diingat namun aman untuk akun MangNime kamu."
    >
      <div className="space-y-5">
        <header className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight leading-tight">
            Kata sandi{" "}
            <span className="font-serif italic font-normal text-accent">
              baru
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Buat kata sandi baru untuk mengamankan akun MangNime kamu.
          </p>
        </header>

        {done ? (
          <div className="space-y-4 py-1">
            <div className="px-4 py-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold leading-relaxed">
              Kata sandi berhasil diperbarui! Mengarahkan ke profil...
            </div>
            <Link
              href="/profile"
              className="w-full h-11 inline-flex items-center justify-center rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs sm:text-sm font-bold shadow-vogue-blush active:scale-[0.98] transition-all"
            >
              Buka Profil
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <label htmlFor="reset-pass" className="sr-only">
                Kata Sandi Baru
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
                id="reset-pass"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="new-password"
                disabled={loading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kata sandi baru (minimal 6 karakter)"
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

            <div className="relative">
              <label htmlFor="reset-confirm" className="sr-only">
                Konfirmasi Kata Sandi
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
                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                />
              </svg>
              <input
                id="reset-confirm"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="new-password"
                disabled={loading}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ketik ulang kata sandi baru"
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
              {loading ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
            </button>
          </form>
        )}
      </div>
    </AuthGlassShell>
  );
}
