"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

const AvatarCropModal = dynamic(
  () => import("@/components/profile/AvatarCropModal"),
  { ssr: false },
);

const FALLBACK_AVATAR = "https://placehold.co/160x160/F8E8EA/CF4A6C?text=MN";
const PLACEHOLDER_PATTERN = /\{[^}]+\}/;

function isValidHistoryEntry(slug, item) {
  if (!slug || !item || typeof item !== "object") return false;
  if (PLACEHOLDER_PATTERN.test(String(slug))) return false;
  if (!item.title || PLACEHOLDER_PATTERN.test(String(item.title))) return false;
  if (item.url && PLACEHOLDER_PATTERN.test(String(item.url))) return false;
  if (
    item.episodeNumber &&
    PLACEHOLDER_PATTERN.test(String(item.episodeNumber))
  ) {
    return false;
  }
  if (item.chapter && PLACEHOLDER_PATTERN.test(String(item.chapter))) {
    return false;
  }
  return true;
}

function isValidImageUrl(url) {
  if (!url || typeof url !== "string") return false;
  if (PLACEHOLDER_PATTERN.test(url)) return false;
  return /^https?:\/\//i.test(url) || url.startsWith("/");
}

function topicToHref(topicId = "") {
  if (!topicId) return null;
  if (topicId === "komunitas-homepage") return "/";
  if (topicId.startsWith("anime-")) return `/anime/${topicId.slice(6)}`;
  if (topicId.startsWith("episode-")) return `/episode/${topicId.slice(8)}`;
  if (topicId.startsWith("komik-")) return `/komik/${topicId.slice(6)}`;
  return null;
}

function HistoryThumb({ src, title }) {
  const [failed, setFailed] = useState(false);
  const valid = isValidImageUrl(src) && !failed;

  if (!valid) {
    const initials = String(title || "MN")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
    return (
      <div className="w-10 h-14 rounded-lg bg-surface border border-subtle flex items-center justify-center font-serif italic text-xs font-bold text-accent shrink-0">
        {initials || "MN"}
      </div>
    );
  }

  return (
    <div className="w-10 h-14 relative rounded-lg overflow-hidden bg-surface border border-subtle shrink-0">
      <Image
        src={src}
        alt={title || "Riwayat"}
        fill
        unoptimized
        sizes="44px"
        onError={() => setFailed(true)}
        className="object-cover"
      />
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const supabaseRef = useRef(null);
  if (!supabaseRef.current) {
    supabaseRef.current = createClient();
  }
  const supabase = supabaseRef.current;

  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [rawImageSrc, setRawImageSrc] = useState("");

  const [bookmarkCount, setBookmarkCount] = useState(0);
  const [historyItems, setHistoryItems] = useState([]);

  // Admin State (Statistik & Moderasi Komentar)
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [adminStats, setAdminStats] = useState({
    totalUsers: 0,
    usersSource: "users",
    totalComments: 0,
    todayComments: 0,
    activeTopics: 0,
  });
  const [modComments, setModComments] = useState([]);
  const [modQuery, setModQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fileInputRef = useRef(null);

 const isAdmin = user?.app_metadata?.role === "admin";

  const loadAdminData = useCallback(async () => {
    setAdminLoading(true);
    setAdminError("");
    try {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const [commentsRes, countRes, todayRes, profilesRes] =
        await Promise.allSettled([
          supabase
            .from("comments")
            .select(
              "id, user_id, user_name, user_avatar, user_role, topic_id, content, image_url, created_at",
            )
            .order("created_at", { ascending: false })
            .limit(60),
          supabase
            .from("comments")
            .select("id", { count: "exact", head: true }),
          supabase
            .from("comments")
            .select("id", { count: "exact", head: true })
            .gte("created_at", todayStart.toISOString()),
          supabase
            .from("profiles")
            .select("id", { count: "exact", head: true }),
        ]);

      const rows =
        commentsRes.status === "fulfilled" && !commentsRes.value.error
          ? commentsRes.value.data || []
          : [];

      if (commentsRes.status === "fulfilled" && commentsRes.value.error) {
        setAdminError(
          commentsRes.value.error.message || "Gagal memuat data komentar.",
        );
      }

      const totalComments =
        countRes.status === "fulfilled" &&
        !countRes.value.error &&
        typeof countRes.value.count === "number"
          ? countRes.value.count
          : rows.length;

      const todayComments =
        todayRes.status === "fulfilled" &&
        !todayRes.value.error &&
        typeof todayRes.value.count === "number"
          ? todayRes.value.count
          : 0;

      const uniqueTopics = new Set(rows.map((r) => r.topic_id).filter(Boolean));
      const uniqueCommenters = new Set(
        rows.map((r) => r.user_id).filter(Boolean),
      );

      let totalUsers = uniqueCommenters.size;
      let usersSource = "aktif";
      if (
        profilesRes.status === "fulfilled" &&
        !profilesRes.value.error &&
        typeof profilesRes.value.count === "number"
      ) {
        totalUsers = profilesRes.value.count;
        usersSource = "terdaftar";
      }

      setModComments(rows);
      setAdminStats({
        totalUsers,
        usersSource,
        totalComments,
        todayComments,
        activeTopics: uniqueTopics.size,
      });
    } catch (err) {
      setAdminError(err?.message || "Gagal memuat panel admin.");
    } finally {
      setAdminLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    document.title = "Profil Akun - MangNime";

    const init = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setCheckingAuth(false);
        return;
      }

      const u = session.user;
      setUser(u);
      setFullName(u.user_metadata?.full_name || "");
      setAvatarUrl(u.user_metadata?.avatar_url || "");
      setCheckingAuth(false);
    };

    init();

    // Baca statistik lokal + bersihkan entry placeholder/corrupt
    try {
      const bm = JSON.parse(localStorage.getItem("mangnime_bookmarks")) || [];
      setBookmarkCount(Array.isArray(bm) ? bm.length : 0);

      const hist = JSON.parse(localStorage.getItem("mangnime_history")) || {};
      const cleanAnime = {};
      const cleanKomik = {};
      let pruned = false;

      for (const [slug, item] of Object.entries(hist.anime || {})) {
        if (isValidHistoryEntry(slug, item)) {
          cleanAnime[slug] = item;
        } else {
          pruned = true;
        }
      }
      for (const [slug, item] of Object.entries(hist.komik || {})) {
        if (isValidHistoryEntry(slug, item)) {
          cleanKomik[slug] = item;
        } else {
          pruned = true;
        }
      }

      if (pruned) {
        localStorage.setItem(
          "mangnime_history",
          JSON.stringify({ ...hist, anime: cleanAnime, komik: cleanKomik }),
        );
      }

      const merged = [
        ...Object.entries(cleanAnime).map(([slug, item]) => ({
          ...item,
          slug,
          kind: "Anime",
          sub: item.episodeNumber
            ? `Ep ${item.episodeNumber}`
            : "Terakhir ditonton",
        })),
        ...Object.entries(cleanKomik).map(([slug, item]) => ({
          ...item,
          slug,
          kind: "Komik",
          sub: item.chapter || "Terakhir dibaca",
        })),
      ].sort((a, b) =>
        String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")),
      );

      setHistoryItems(merged.slice(0, 6));
    } catch {}
  }, [supabase]);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  useEffect(() => {
    return () => {
      if (rawImageSrc) URL.revokeObjectURL(rawImageSrc);
    };
  }, [rawImageSrc]);

  const filteredModComments = useMemo(() => {
    const q = modQuery.trim().toLowerCase();
    if (!q) return modComments;
    return modComments.filter(
      (c) =>
        String(c.user_name || "")
          .toLowerCase()
          .includes(q) ||
        String(c.content || "")
          .toLowerCase()
          .includes(q) ||
        String(c.topic_id || "")
          .toLowerCase()
          .includes(q),
    );
  }, [modComments, modQuery]);

  const handleDeleteComment = async (commentId) => {
    setDeletingId(commentId);
    setAdminError("");
    const { error } = await supabase
      .from("comments")
      .delete()
      .eq("id", commentId);

    if (error) {
      setAdminError(
        error.message ||
          "Gagal menghapus komentar. Pastikan policy RLS admin sudah mengizinkan DELETE.",
      );
    } else {
      setModComments((prev) => prev.filter((c) => c.id !== commentId));
      setAdminStats((prev) => ({
        ...prev,
        totalComments: Math.max(0, prev.totalComments - 1),
      }));
    }
    setConfirmDeleteId(null);
    setDeletingId(null);
  };

  const handleSelectFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFeedback({ type: "error", message: "Pilih file gambar yang valid." });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFeedback({
        type: "error",
        message: "Ukuran file maksimal 5MB sebelum dipotong.",
      });
      return;
    }

    setFeedback({ type: "", message: "" });
    if (rawImageSrc) URL.revokeObjectURL(rawImageSrc);
    const previewUrl = URL.createObjectURL(file);
    setRawImageSrc(previewUrl);
    setCropModalOpen(true);

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleConfirmCroppedAvatar = async (blob) => {
    if (!user || !blob) return;
    setUploadingAvatar(true);
    setFeedback({ type: "", message: "" });

    try {
      const fileName = `avatar-${user.id}-${Date.now()}.webp`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, blob, {
          contentType: "image/webp",
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data: pub } = supabase.storage
        .from("avatars")
        .getPublicUrl(fileName);

      if (!pub?.publicUrl) throw new Error("Gagal mendapatkan URL foto.");

      const { data: updated, error: updateErr } =
        await supabase.auth.updateUser({
          data: {
            avatar_url: pub.publicUrl,
          },
        });

      if (updateErr) throw updateErr;

      setUser(updated.user);
      setAvatarUrl(pub.publicUrl);
      setCropModalOpen(false);
      setFeedback({
        type: "success",
        message: "Foto profil berhasil diperbarui.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err?.message || "Gagal mengunggah foto profil.",
      });
      setCropModalOpen(false);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user || uploadingAvatar) return;
    setUploadingAvatar(true);
    setFeedback({ type: "", message: "" });

    const { data, error } = await supabase.auth.updateUser({
      data: { avatar_url: null },
    });

    if (error) {
      setFeedback({
        type: "error",
        message: error.message || "Gagal menghapus foto profil.",
      });
    } else {
      setUser(data.user);
      setAvatarUrl("");
      setFeedback({
        type: "success",
        message: "Foto profil dikembalikan ke bawaan.",
      });
    }
    setUploadingAvatar(false);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    setFeedback({ type: "", message: "" });

    const { data, error } = await supabase.auth.updateUser({
      data: {
        full_name: fullName.trim() || user.email.split("@")[0],
      },
    });

    if (error) {
      setFeedback({
        type: "error",
        message: error.message || "Gagal memperbarui nama profil.",
      });
    } else {
      setUser(data.user);
      setFeedback({
        type: "success",
        message: "Nama tampilan berhasil disimpan.",
      });
    }
    setSaving(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const clearHistory = () => {
    localStorage.removeItem("mangnime_history");
    setHistoryItems([]);
  };

  if (checkingAuth) {
    return (
      <div className="container mx-auto max-w-[1100px] px-4 md:px-8 pt-8 pb-28 lg:pb-16 animate-pulse space-y-6">
        <div className="h-36 rounded-3xl bg-surface border border-subtle" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 rounded-3xl bg-surface border border-subtle" />
          <div className="h-72 rounded-3xl bg-surface border border-subtle" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto max-w-lg px-4 py-20 text-center animate-fade-in">
        <div className="bg-surface/90 border border-subtle rounded-3xl p-8 shadow-gfx-sm space-y-4">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
            Akses Akun
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-ink">
            Masuk ke{" "}
            <span className="font-serif italic font-normal text-accent">
              MangNime
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-muted leading-relaxed">
            Kamu perlu login terlebih dahulu untuk melihat dan mengelola halaman
            profil akunmu.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Link
              href="/login?next=/profile"
              className="px-6 py-2.5 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold shadow-vogue-blush transition-all active:scale-95"
            >
              Masuk Sekarang
            </Link>
            <Link
              href="/register"
              className="px-6 py-2.5 rounded-full bg-canvas hover:bg-tint border border-strong/70 text-ink text-xs font-bold transition-all"
            >
              Daftar Akun
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const displayName =
    user.user_metadata?.full_name || user.email?.split("@")[0] || "Pengguna";

  return (
    <div className="container mx-auto max-w-[1160px] px-4 md:px-8 pt-6 pb-28 lg:pb-16 space-y-8 animate-fade-in">
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={handleSelectFile}
        className="hidden"
      />

      {/* Profile Hero Banner */}
      <header className="bg-surface/90 dark:bg-[#191317] border border-subtle dark:border-[#2C2227] rounded-3xl p-5 sm:p-7 shadow-gfx-sm flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Ubah foto profil"
            className="group relative w-16 h-16 sm:w-20 sm:h-20 rounded-full shrink-0 active:scale-95 transition-transform"
          >
            <div className="w-full h-full rounded-full overflow-hidden border-2 border-strong bg-canvas">
              <Image
                src={avatarUrl || FALLBACK_AVATAR}
                alt={displayName}
                width={80}
                height={80}
                unoptimized
                className="w-full h-full object-cover group-hover:brightness-90 transition-all"
              />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-accent text-accent-ink border-2 border-surface flex items-center justify-center shadow-sm">
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                />
                <circle cx="12" cy="13" r="3" />
              </svg>
            </span>
          </button>

          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
                {isAdmin ? "Admin Console" : "Member Profile"}
              </span>
              {isAdmin && (
                <span className="px-2 py-0.5 rounded-full bg-accent/15 border border-accent/35 font-mono text-[9px] font-bold uppercase tracking-wider text-accent">
                  Admin
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-ink truncate">
              {displayName}
            </h1>
            <p className="text-xs text-muted truncate">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/bookmark"
            className="px-4 py-2.5 rounded-full bg-canvas dark:bg-[#241B20] hover:bg-tint dark:hover:bg-[#30242B] border border-subtle dark:border-[#32262C] text-xs font-bold text-ink transition-colors"
          >
            Koleksi ({bookmarkCount})
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2.5 rounded-full bg-accent/10 hover:bg-accent text-accent hover:text-accent-ink border border-accent/30 text-xs font-bold transition-all active:scale-95"
          >
            Keluar
          </button>
        </div>
      </header>

      {/* =========================================================
          ADMIN PANEL — Hanya tampil untuk akun role "admin"
         ========================================================= */}
      {isAdmin && (
        <section className="bg-surface/95 dark:bg-[#191317] border border-subtle dark:border-[#2C2227] rounded-3xl p-5 sm:p-7 shadow-gfx-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-subtle dark:border-[#2B2126]">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent block">
                Administrator // Control Panel
              </span>
              <h2 className="text-lg sm:text-2xl font-extrabold text-ink mt-0.5">
                Statistik &amp;{" "}
                <span className="font-serif italic font-normal text-accent">
                  Moderasi Komentar
                </span>
              </h2>
            </div>

            <button
              type="button"
              disabled={adminLoading}
              onClick={loadAdminData}
              className="px-4 py-2 rounded-full bg-canvas dark:bg-[#241B20] hover:bg-tint dark:hover:bg-[#30242B] border border-subtle dark:border-[#32262C] text-xs font-bold text-ink hover:text-accent transition-all active:scale-95 disabled:opacity-50"
            >
              {adminLoading ? "Memuat..." : "Muat Ulang"}
            </button>
          </div>

          {/* 4 Kartu Statistik */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                label:
                  adminStats.usersSource === "terdaftar"
                    ? "Total Pengguna"
                    : "Pengguna Aktif",
                value: adminStats.totalUsers,
                hint:
                  adminStats.usersSource === "terdaftar"
                    ? "Akun di database"
                    : "Unik di komentar",
              },
              {
                label: "Total Komentar",
                value: adminStats.totalComments,
                hint: "Semua halaman",
              },
              {
                label: "Komentar Hari Ini",
                value: adminStats.todayComments,
                hint: "Sejak 00:00 WIB",
              },
              {
                label: "Topik Aktif",
                value: adminStats.activeTopics,
                hint: "Dari 60 terbaru",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-4 rounded-2xl bg-canvas/85 dark:bg-[#221A1F] border border-subtle dark:border-[#32262C] space-y-1"
              >
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted block truncate">
                  {stat.label}
                </span>
                <p className="text-2xl sm:text-3xl font-extrabold text-ink font-mono">
                  {adminLoading ? "…" : stat.value}
                </p>
                <span className="text-[11px] text-muted block truncate">
                  {stat.hint}
                </span>
              </div>
            ))}
          </div>

          {/* Filter Moderasi */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-xs font-bold text-ink">
              Daftar Komentar Terbaru{" "}
              <span className="font-mono text-muted font-semibold">
                ({filteredModComments.length})
              </span>
            </p>
            <input
              type="text"
              value={modQuery}
              onChange={(e) => setModQuery(e.target.value)}
              placeholder="Cari nama, isi komentar, atau topik..."
              className="w-full sm:w-72 px-4 py-2 rounded-full bg-canvas dark:bg-[#241B20] border border-subtle dark:border-[#32262C] focus:border-accent/60 text-xs text-ink placeholder:text-muted outline-none transition-colors"
            />
          </div>

          {adminError && (
            <div className="px-4 py-2.5 rounded-2xl bg-accent/10 border border-accent/35 text-accent text-xs font-bold">
              {adminError}
            </div>
          )}

          {/* List Komentar untuk Dimoderasi */}
          <div className="max-h-[460px] overflow-y-auto custom-scrollbar pr-1 space-y-2.5">
            {adminLoading && modComments.length === 0 ? (
              <div className="space-y-2.5 animate-pulse">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-20 rounded-2xl bg-canvas dark:bg-[#221A1F] border border-subtle"
                  />
                ))}
              </div>
            ) : filteredModComments.length === 0 ? (
              <div className="py-12 text-center rounded-2xl bg-canvas/60 dark:bg-[#221A1F]/60 border border-subtle dark:border-[#32262C] text-xs text-muted">
                Tidak ada komentar yang cocok.
              </div>
            ) : (
              filteredModComments.map((c) => {
                const topicHref = topicToHref(c.topic_id);
                const isConfirming = confirmDeleteId === c.id;
                const isDeleting = deletingId === c.id;

                return (
                  <div
                    key={c.id}
                    className="p-3.5 sm:p-4 rounded-2xl bg-canvas/85 dark:bg-[#221A1F] border border-subtle dark:border-[#32262C] flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <Image
                        src={c.user_avatar || FALLBACK_AVATAR}
                        alt={c.user_name || "User"}
                        width={36}
                        height={36}
                        unoptimized
                        className="w-9 h-9 rounded-full object-cover border border-subtle shrink-0 bg-surface"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-xs font-extrabold text-ink truncate max-w-[180px]">
                            {c.user_name || "Anonim"}
                          </span>
                          {c.user_role === "admin" && (
                            <span className="px-1.5 py-0.5 rounded-full bg-accent/15 text-accent font-mono text-[9px] font-bold uppercase">
                              Admin
                            </span>
                          )}
                          <span className="font-mono text-[10px] text-muted">
                            {new Date(c.created_at).toLocaleString("id-ID", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <p className="text-xs text-ink/90 whitespace-pre-wrap break-words leading-relaxed">
                          {c.content ||
                            (c.image_url ? "[Lampiran Gambar]" : "")}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {topicHref ? (
                            <Link
                              href={topicHref}
                              prefetch={false}
                              className="font-mono text-[10px] font-bold text-accent hover:underline truncate max-w-[260px]"
                            >
                              {c.topic_id} &#8599;
                            </Link>
                          ) : (
                            <span className="font-mono text-[10px] text-muted truncate max-w-[260px]">
                              {c.topic_id}
                            </span>
                          )}
                          {c.image_url && (
                            <a
                              href={c.image_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-[10px] text-muted hover:text-ink underline"
                            >
                              Lihat gambar
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Tombol Hapus Komentar */}
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteComment(c.id)}
                            className="px-3 py-1.5 rounded-full bg-accent text-accent-ink text-[11px] font-bold shadow-vogue-blush active:scale-95 transition-all disabled:opacity-50"
                          >
                            {isDeleting ? "Menghapus..." : "Ya, Hapus"}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-1.5 rounded-full bg-surface dark:bg-[#191317] border border-subtle text-[11px] font-bold text-muted hover:text-ink"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(c.id)}
                          className="px-3.5 py-1.5 rounded-full bg-surface dark:bg-[#191317] hover:bg-accent/15 border border-subtle dark:border-[#32262C] hover:border-accent/40 text-[11px] font-bold text-muted hover:text-accent transition-all active:scale-95"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pengaturan Profil */}
        <section className="lg:col-span-2 bg-surface/90 dark:bg-[#191317] border border-subtle dark:border-[#2C2227] rounded-3xl p-5 sm:p-7 shadow-gfx-sm space-y-6">
          <div className="pb-3 border-b border-subtle dark:border-[#2B2126]">
            <h2 className="text-lg sm:text-xl font-extrabold text-ink">
              Pengaturan{" "}
              <span className="font-serif italic font-normal text-accent">
                Profil
              </span>
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Nama dan foto ini akan tampil saat kamu berkomentar di forum
              diskusi.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-canvas/75 dark:bg-[#221A1F] border border-subtle dark:border-[#32262C]">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-full overflow-hidden border border-strong bg-surface shrink-0">
                <Image
                  src={avatarUrl || FALLBACK_AVATAR}
                  alt="Preview Avatar"
                  width={48}
                  height={48}
                  unoptimized
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-ink">
                  Foto Profil
                </p>
                <p className="text-[11px] text-muted">
                  Bisa potong, zoom, dan putar sebelum disimpan.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-full bg-surface dark:bg-[#191317] hover:bg-tint dark:hover:bg-[#2B2127] border border-subtle dark:border-[#32262C] text-xs font-bold text-ink hover:text-accent transition-all active:scale-95 disabled:opacity-50"
              >
                {uploadingAvatar ? "Memproses..." : "Ubah Foto"}
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={handleRemoveAvatar}
                  className="px-3.5 py-2 rounded-full bg-transparent hover:bg-accent/10 text-xs font-bold text-muted hover:text-accent transition-colors disabled:opacity-50"
                >
                  Hapus
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="space-y-1.5">
              <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted pl-2 block">
                Nama Tampilan
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nama panggilanmu..."
                maxLength={40}
                className="w-full px-4 py-3 rounded-2xl bg-canvas dark:bg-[#241B20] border border-subtle dark:border-[#32262C] focus:border-accent/60 text-xs sm:text-sm text-ink placeholder:text-muted outline-none transition-colors"
              />
            </div>

            {feedback.message && (
              <div
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold border ${
                  feedback.type === "error"
                    ? "bg-accent/10 border-accent/35 text-accent"
                    : "bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300"
                }`}
              >
                {feedback.message}
              </div>
            )}

            <div className="pt-1 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs sm:text-sm font-bold shadow-vogue-blush active:scale-95 transition-all disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </section>

        {/* Riwayat Terakhir Lokal */}
        <section className="bg-surface/90 dark:bg-[#191317] border border-subtle dark:border-[#2C2227] rounded-3xl p-5 sm:p-6 shadow-gfx-sm flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-subtle dark:border-[#2B2126]">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-ink">
                Riwayat{" "}
                <span className="font-serif italic font-normal text-accent">
                  Terakhir
                </span>
              </h2>
              <p className="font-mono text-[10px] text-muted uppercase">
                Tersimpan di perangkat
              </p>
            </div>
            {historyItems.length > 0 && (
              <button
                type="button"
                onClick={clearHistory}
                className="text-[11px] font-bold text-muted hover:text-accent transition-colors"
              >
                Hapus
              </button>
            )}
          </div>

          {historyItems.length > 0 ? (
            <div className="space-y-2">
              {historyItems.map((item) => (
                <Link
                  key={`${item.kind}-${item.slug}`}
                  href={item.url || "/"}
                  prefetch={false}
                  className="group flex items-center gap-3 p-2.5 rounded-2xl bg-canvas/85 dark:bg-[#221A1F] hover:bg-tint/60 dark:hover:bg-[#2C2127] border border-subtle dark:border-[#32262C] transition-all"
                >
                  <HistoryThumb src={item.image} title={item.title} />
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-accent">
                      {item.kind}
                    </span>
                    <p className="text-xs font-bold text-ink group-hover:text-accent truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-muted truncate">
                      {item.sub}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center space-y-1">
              <p className="font-serif italic text-sm text-ink">
                Belum ada riwayat
              </p>
              <p className="text-[11px] text-muted">
                Episode atau chapter yang kamu buka akan muncul di sini.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Modal Editor Foto Profil */}
      <AvatarCropModal
        open={cropModalOpen}
        imageSrc={rawImageSrc}
        uploading={uploadingAvatar}
        onClose={() => setCropModalOpen(false)}
        onConfirm={handleConfirmCroppedAvatar}
      />
    </div>
  );
}
