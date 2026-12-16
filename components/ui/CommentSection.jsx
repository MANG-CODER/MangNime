"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@/utils/supabase/client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useTheme } from "@/components/providers/ThemeProvider";

// Split JS: EmojiPicker baru dimuat saat user membuka picker emoji
const EmojiPicker = dynamic(() => import("emoji-picker-react"), {
  ssr: false,
  loading: () => (
    <div className="w-[290px] h-[340px] rounded-2xl bg-surface border border-strong/70 flex items-center justify-center text-xs text-muted shadow-gfx-md">
      Memuat emoji...
    </div>
  ),
});

const COMMENT_COLUMNS =
  "id, user_id, user_name, user_avatar, user_role, topic_id, content, image_url, parent_id, reactions, created_at";

const REACT_EMOJIS = [
  "😀",
  "😂",
  "🥰",
  "😎",
  "🤔",
  "😭",
  "😡",
  "👍",
  "🙏",
  "✨",
  "🔥",
  "❤️",
];

export default function CommentSection({
  topicId,
  title = "Diskusi Komunitas",
}) {
  const pathname = usePathname();
  const { theme } = useTheme();
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [selectedGifUrl, setSelectedGifUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sortOrder, setSortOrder] = useState("latest");
  const [showEmoji, setShowEmoji] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [activeReactComment, setActiveReactComment] = useState(null);
  const [gifSearchTerm, setGifSearchTerm] = useState("");
  const [gifResults, setGifResults] = useState([]);
  const [isSearchingGif, setIsSearchingGif] = useState(false);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const supabaseRef = useRef(null);
  if (!supabaseRef.current) {
    supabaseRef.current = createClient();
  }
  const supabase = supabaseRef.current;

  useEffect(() => {
    const getSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setUser(session?.user || null);
    };
    getSession();
  }, [supabase]);

  const fetchComments = useCallback(async () => {
    if (!topicId) return;
    const { data, error } = await supabase
      .from("comments")
      .select(COMMENT_COLUMNS)
      .eq("topic_id", topicId)
      .order("created_at", { ascending: sortOrder === "oldest" });
    if (!error) setComments(data || []);
  }, [supabase, topicId, sortOrder]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const searchGiphy = useCallback(async (term) => {
    setIsSearchingGif(true);
    try {
      const apiKey = process.env.NEXT_PUBLIC_GIPHY_API_KEY;
      if (!apiKey) {
        setGifResults([]);
        setIsSearchingGif(false);
        return;
      }
      const endpoint = term.trim()
        ? `https://api.giphy.com/v1/gifs/search?api_key=${apiKey}&q=${encodeURIComponent(term)}&limit=12`
        : `https://api.giphy.com/v1/gifs/trending?api_key=${apiKey}&limit=12`;
      const response = await fetch(endpoint);
      if (!response.ok) return;
      const { data } = await response.json();
      setGifResults(data || []);
    } catch {
      setGifResults([]);
    } finally {
      setIsSearchingGif(false);
    }
  }, []);

  useEffect(() => {
    if (showGifPicker && gifResults.length === 0) searchGiphy("");
  }, [showGifPicker, gifResults.length, searchGiphy]);

  const handleSelectGif = (gifUrl) => {
    setSelectedGifUrl(gifUrl);
    setImageFile(null);
    setImagePreview(gifUrl);
    setShowGifPicker(false);
    setGifSearchTerm("");
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setSelectedGifUrl("");
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const clearAttachment = () => {
    setImageFile(null);
    setSelectedGifUrl("");
    setImagePreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return alert("Silakan login terlebih dahulu!");
    if (!newComment.trim() && !imageFile && !selectedGifUrl) return;

    setLoading(true);
    let finalImageUrl = selectedGifUrl || null;

    if (imageFile) {
      const fileExt = imageFile.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("comment_images")
        .upload(fileName, imageFile);
      if (!uploadError) {
        const { data } = supabase.storage
          .from("comment_images")
          .getPublicUrl(fileName);
        finalImageUrl = data.publicUrl;
      }
    }

    const { error } = await supabase.from("comments").insert([
      {
        user_id: user.id,
        user_name: user.user_metadata?.full_name || user.email.split("@")[0],
        user_avatar:
          user.user_metadata?.avatar_url || "https://placehold.co/100",
        user_role: user.app_metadata?.role === "admin" ? "admin" : "user",
        topic_id: topicId,
        content: newComment,
        image_url: finalImageUrl,
        parent_id: replyTo ? replyTo.id : null,
      },
    ]);

    if (!error) {
      setNewComment("");
      clearAttachment();
      setReplyTo(null);
      fetchComments();
    }
    setLoading(false);
  };

  const toggleReaction = async (comment, emoji) => {
    if (!user) return alert("Login dulu untuk memberi reaction!");

    const currentReactions = JSON.parse(
      JSON.stringify(comment.reactions || {}),
    );
    let usersWhoReacted = currentReactions[emoji] || [];

    if (usersWhoReacted.includes(user.id)) {
      usersWhoReacted = usersWhoReacted.filter((id) => id !== user.id);
    } else {
      usersWhoReacted.push(user.id);
    }

    if (usersWhoReacted.length === 0) {
      delete currentReactions[emoji];
    } else {
      currentReactions[emoji] = usersWhoReacted;
    }

    // Optimistic UI update
    setComments((prev) =>
      prev.map((c) =>
        c.id === comment.id ? { ...c, reactions: currentReactions } : c,
      ),
    );
    setActiveReactComment(null);

    const { error } = await supabase
      .from("comments")
      .update({ reactions: currentReactions })
      .eq("id", comment.id);

    if (error) {
      console.error("Supabase Error Update Reaction:", error);
      alert("Gagal menyimpan reaction!");
      fetchComments();
    }
  };

  const CommentItem = ({ comment, isReply = false, topLevelId = null }) => {
    const [showReplies, setShowReplies] = useState(false);

    let descendants = [];
    if (!isReply) {
      const getDescendants = (parentId) => {
        let result = [];
        const children = comments.filter((c) => c.parent_id === parentId);
        children.forEach((child) => {
          result.push(child);
          result = result.concat(getDescendants(child.id));
        });
        return result;
      };

      descendants = getDescendants(comment.id).sort(
        (a, b) => new Date(a.created_at) - new Date(b.created_at),
      );
    }

    let replyToUsername = null;
    if (isReply && comment.parent_id !== topLevelId) {
      const repliedComment = comments.find((c) => c.id === comment.parent_id);
      if (repliedComment) replyToUsername = repliedComment.user_name;
    }

    return (
      <div
        className={`flex gap-3 md:gap-4 group min-w-0 ${
          isReply
            ? "mt-3 ml-3 sm:ml-10 border-l-2 border-strong/70 pl-3 md:pl-4"
            : "p-4 md:p-5 rounded-2xl bg-canvas/80 dark:bg-canvas/60 border border-subtle hover:border-strong transition-colors"
        }`}
      >
        <Image
          src={comment.user_avatar || "https://placehold.co/100"}
          alt={`Avatar ${comment.user_name}`}
          width={isReply ? 32 : 40}
          height={isReply ? 32 : 40}
          unoptimized
          className={`rounded-full object-cover shrink-0 border border-strong/70 bg-surface ${
            isReply ? "w-8 h-8" : "w-9 h-9 md:w-10 md:h-10"
          }`}
        />

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1">
            <span className="font-bold text-ink text-xs sm:text-sm truncate max-w-[200px]">
              {comment.user_name}
            </span>
            {comment.user_role === "admin" && (
              <span className="bg-accent/15 border border-accent/35 text-accent font-mono text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                Admin
              </span>
            )}
            <span className="font-mono text-[10px] text-muted">
              {new Date(comment.created_at).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>

          <p className="text-ink/90 text-xs sm:text-sm whitespace-pre-wrap break-words leading-relaxed mb-3">
            {replyToUsername && (
              <span className="text-accent font-bold mr-1.5">
                @{replyToUsername}
              </span>
            )}
            {comment.content}
          </p>

          {comment.image_url && (
            <Image
              src={comment.image_url}
              alt="Attachment"
              width={400}
              height={240}
              unoptimized
              className="max-h-56 w-auto rounded-2xl border border-subtle bg-surface object-contain mb-3"
            />
          )}

          <div className="flex flex-wrap items-center gap-2 relative">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setReplyTo(comment);
                if (textareaRef.current) {
                  textareaRef.current.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  });
                  setTimeout(() => textareaRef.current?.focus(), 400);
                }
              }}
              className="text-[11px] text-muted hover:text-accent font-bold px-2.5 py-1 rounded-full bg-surface hover:bg-tint border border-subtle transition-colors"
            >
              Balas
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveReactComment(
                  activeReactComment === comment.id ? null : comment.id,
                )
              }
              className="text-[11px] text-muted hover:text-accent font-bold px-2.5 py-1 rounded-full bg-surface hover:bg-tint border border-subtle transition-colors"
            >
              + Reaksi
            </button>

            {activeReactComment === comment.id && (
              <div className="absolute top-9 left-0 bg-surface border border-strong rounded-2xl p-2 shadow-gfx-md z-20 flex flex-wrap gap-1 animate-fade-in max-w-[calc(100vw-4rem)]">
                {REACT_EMOJIS.map((em, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggleReaction(comment, em)}
                    className="text-base sm:text-lg hover:scale-125 active:scale-95 transition-transform px-1"
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            {comment.reactions &&
              Object.entries(comment.reactions).map(([emoji, users]) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => toggleReaction(comment, emoji)}
                  className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-all active:scale-95 ${
                    users.includes(user?.id)
                      ? "bg-accent/15 border-accent/50 text-accent"
                      : "bg-surface border-subtle text-muted hover:border-strong"
                  }`}
                >
                  <span>{emoji}</span>
                  <span className="font-mono text-[10px]">{users.length}</span>
                </button>
              ))}
          </div>

          {!isReply && descendants.length > 0 && (
            <button
              type="button"
              onClick={() => setShowReplies(!showReplies)}
              className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-accent hover:opacity-85 transition-opacity bg-tint/70 dark:bg-accent/15 border border-strong/60 dark:border-accent/30 px-3 py-1 rounded-full w-max"
            >
              {showReplies
                ? "Sembunyikan Balasan ▲"
                : `Lihat ${descendants.length} Balasan ▼`}
            </button>
          )}

          {!isReply && showReplies && (
            <div className="mt-2 flex flex-col">
              {descendants.map((child) => (
                <CommentItem
                  key={child.id}
                  comment={child}
                  isReply={true}
                  topLevelId={comment.id}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const parentComments = comments.filter((c) => !c.parent_id);
  const cleanTitle = title.replace("💬 ", "");

  return (
    <section className="mt-10 w-full max-w-[1400px] mx-auto bg-surface/90 border border-subtle rounded-3xl p-4 sm:p-7 md:p-8 shadow-gfx-sm animate-fade-in">
      {/* Header Komunitas */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-3.5 pb-4 border-b border-subtle">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
            <span>Forum Diskusi</span>
            <span className="text-strong">·</span>
            <span className="text-muted">{comments.length} Komentar</span>
          </div>
          <h3 className="text-xl md:text-2xl font-extrabold text-ink tracking-tight">
            {cleanTitle.split(" ")[0]}{" "}
            <span className="font-serif italic font-normal text-accent">
              {cleanTitle.split(" ").slice(1).join(" ") || "Komunitas"}
            </span>
          </h3>
        </div>

        {/* Sort Switcher */}
        <div className="flex items-center bg-canvas p-1 rounded-full border border-subtle text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setSortOrder("latest")}
            className={`px-3.5 py-1.5 rounded-full transition-all ${
              sortOrder === "latest"
                ? "bg-surface text-accent shadow-gfx-sm border border-subtle"
                : "text-muted hover:text-ink"
            }`}
          >
            Terbaru
          </button>
          <button
            type="button"
            onClick={() => setSortOrder("oldest")}
            className={`px-3.5 py-1.5 rounded-full transition-all ${
              sortOrder === "oldest"
                ? "bg-surface text-accent shadow-gfx-sm border border-subtle"
                : "text-muted hover:text-ink"
            }`}
          >
            Terlama
          </button>
        </div>
      </div>

      {/* Input Composer Box */}
      <div className="bg-canvas/85 dark:bg-canvas/65 rounded-2xl border border-subtle mb-6">
        {user ? (
          <form onSubmit={handleSubmit} className="relative p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between text-xs text-muted mb-2.5 pb-2.5 border-b border-subtle gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
                <span className="truncate">
                  Sebagai{" "}
                  <strong className="text-ink">
                    {user.user_metadata?.full_name || user.email.split("@")[0]}
                  </strong>
                </span>
              </div>

              {replyTo && (
                <div className="flex items-center gap-2 bg-tint/80 dark:bg-accent/15 border border-strong/60 text-accent px-3 py-0.5 rounded-full text-[11px]">
                  <span className="truncate max-w-[160px]">
                    Balas <b>@{replyTo.user_name}</b>
                  </span>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="hover:text-ink font-bold"
                    aria-label="Batalkan balasan"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            <textarea
              ref={textareaRef}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={
                replyTo
                  ? `Tulis balasan untuk ${replyTo.user_name}...`
                  : "Tulis komentar atau pendapatmu..."
              }
              className="w-full bg-transparent text-ink placeholder:text-muted/70 outline-none resize-none min-h-[88px] text-sm leading-relaxed"
            />

            {imagePreview && (
              <div className="relative inline-block mt-2 mb-3">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="h-32 object-contain rounded-2xl border border-strong/60 bg-surface"
                />
                <button
                  type="button"
                  onClick={clearAttachment}
                  aria-label="Hapus lampiran"
                  className="absolute -top-2 -right-2 bg-accent text-accent-ink rounded-full w-6 h-6 flex items-center justify-center text-xs font-extrabold shadow-sm"
                >
                  ✕
                </button>
              </div>
            )}

            <div className="flex flex-wrap justify-between items-center mt-2.5 pt-2.5 border-t border-subtle gap-3 relative">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowEmoji(!showEmoji);
                    setShowGifPicker(false);
                  }}
                  className="w-9 h-9 rounded-full bg-surface hover:bg-tint border border-subtle flex items-center justify-center text-muted hover:text-accent transition-colors"
                  title="Tambah Emoji"
                  aria-label="Tambah Emoji"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </button>

                {showEmoji && (
                  <div className="absolute top-12 left-0 z-50 max-w-[calc(100vw-3rem)] overflow-hidden rounded-2xl shadow-gfx-md">
                    <EmojiPicker
                      onEmojiClick={(e) => {
                        setNewComment((prev) => prev + e.emoji);
                        setShowEmoji(false);
                      }}
                      theme={theme === "dark" ? "dark" : "light"}
                      width={290}
                      height={360}
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowGifPicker(!showGifPicker);
                    setShowEmoji(false);
                  }}
                  className="px-3 h-9 rounded-full bg-surface hover:bg-tint border border-subtle text-muted hover:text-accent transition-colors font-mono font-bold text-[11px]"
                >
                  GIF
                </button>

                {showGifPicker && (
                  <div className="absolute top-12 left-0 bg-surface border border-strong rounded-2xl p-3.5 shadow-gfx-md z-50 w-[290px] sm:w-[330px] max-w-[calc(100vw-3rem)]">
                    <div className="flex gap-2 mb-3">
                      <input
                        type="text"
                        placeholder="Cari GIF..."
                        value={gifSearchTerm}
                        onChange={(e) => setGifSearchTerm(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            searchGiphy(gifSearchTerm);
                          }
                        }}
                        className="flex-1 min-w-0 bg-canvas border border-subtle rounded-full text-xs px-3.5 py-2 text-ink placeholder:text-muted outline-none focus:border-strong"
                      />
                      <button
                        type="button"
                        onClick={() => searchGiphy(gifSearchTerm)}
                        className="bg-accent text-accent-ink px-3.5 rounded-full font-bold text-xs shrink-0"
                      >
                        Cari
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 max-h-[210px] overflow-y-auto custom-scrollbar">
                      {isSearchingGif ? (
                        <div className="col-span-2 text-center text-xs text-muted py-6">
                          Mencari GIF...
                        </div>
                      ) : (
                        gifResults.map((gif) => (
                          <img
                            key={gif.id}
                            src={gif.images.fixed_height_small.url}
                            alt="gif"
                            onClick={() =>
                              handleSelectGif(gif.images.downsized_medium.url)
                            }
                            className="w-full h-24 object-cover rounded-xl cursor-pointer hover:opacity-80 transition-opacity bg-canvas"
                          />
                        ))
                      )}
                    </div>
                  </div>
                )}

                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-9 h-9 rounded-full bg-surface hover:bg-tint border border-subtle flex items-center justify-center text-muted hover:text-accent transition-colors"
                  title="Upload Gambar"
                  aria-label="Upload Gambar"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                </button>
              </div>

              <button
                type="submit"
                disabled={
                  loading ||
                  (!newComment.trim() && !imageFile && !selectedGifUrl)
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:opacity-90 text-accent-ink font-bold text-xs rounded-full shadow-vogue-blush transition-all active:scale-95 disabled:opacity-40"
              >
                <span>
                  {loading
                    ? "Mengirim..."
                    : replyTo
                      ? "Balas"
                      : "Kirim Komentar"}
                </span>
                <span>&rarr;</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 sm:p-8 text-center flex flex-col items-center justify-center space-y-2">
            <p className="font-serif italic text-lg text-ink">
              Bergabung dalam Diskusi
            </p>
            <p className="text-muted text-xs max-w-xs">
              Masuk ke akunmu untuk ikut berkomentar, membalas, dan memberi
              reaksi.
            </p>
            <div className="pt-2">
              <Link
                href={`/login?next=${encodeURIComponent(pathname || "/")}`}
                className="inline-flex px-6 py-2.5 bg-accent hover:opacity-90 text-accent-ink rounded-full text-xs font-bold transition-all shadow-vogue-blush active:scale-95"
              >
                Masuk Sekarang
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Daftar Komentar */}
      <div className="space-y-3">
        {comments.length === 0 ? (
          <div className="text-center py-10 rounded-2xl bg-canvas/55 border border-subtle">
            <p className="font-serif italic text-base text-ink mb-1">
              Belum ada obrolan
            </p>
            <p className="text-muted text-xs">
              Jadilah yang pertama meninggalkan komentar di sini.
            </p>
          </div>
        ) : (
          parentComments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} />
          ))
        )}
      </div>
    </section>
  );
}
