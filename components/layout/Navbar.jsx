"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/utils/supabase/client";
import SearchBar from "./SearchBar";
import RateLimitMeter from "./RateLimitMeter";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useRateLimitUsage } from "@/hooks/useRateLimitUsage";
import { openRateGuide } from "./rateGuideEvents";

// Filled symbols sesuai Apple HIG untuk Tab Bar iOS
const MOBILE_TABS = [
  {
    label: "Beranda",
    href: "/",
    icon: (
      <path d="M11.47 3.841a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.061l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 1 0 1.061 1.06l8.69-8.689Z M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z" />
    ),
  },
  {
    label: "Anime",
    href: "/ongoing",
    icon: (
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12Zm14.024-.983a1.125 1.125 0 0 1 0 1.966l-5.603 3.113A1.125 1.125 0 0 1 9 15.113V8.887c0-.857.921-1.4 1.671-.983l5.603 3.113Z"
      />
    ),
  },
  {
    label: "Komik",
    href: "/komik/popular",
    icon: (
      <path d="M11.25 4.533A9.707 9.707 0 0 0 6 3a9.735 9.735 0 0 0-3.25.555.75.75 0 0 0-.5.707v14.25a.75.75 0 0 0 1 .707A8.237 8.237 0 0 1 6 18.75c1.995 0 3.823.707 5.25 1.886V4.533ZM12.75 20.636A8.214 8.214 0 0 1 18 18.75c.966 0 1.89.166 2.75.47a.75.75 0 0 0 1-.708V4.262a.75.75 0 0 0-.5-.707A9.735 9.735 0 0 0 18 3a9.707 9.707 0 0 0-5.25 1.533v16.103Z" />
    ),
  },
  {
    label: "Jadwal",
    href: "/schedule",
    icon: (
      <path d="M12.75 12.75a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM7.5 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM8.25 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM9.75 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM10.5 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM12 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM12.75 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM14.25 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM15 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM16.5 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM15 12.75a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM16.5 13.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM6.75 2.25A.75.75 0 0 1 7.5 3v1.5h9V3A.75.75 0 0 1 18 3v1.5h.75a3 3 0 0 1 3 3v11.25a3 3 0 0 1-3 3H5.25a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3H6V3a.75.75 0 0 1 .75-.75Zm13.5 9a1.5 1.5 0 0 0-1.5-1.5H5.25a1.5 1.5 0 0 0-1.5 1.5v7.5a1.5 1.5 0 0 0 1.5 1.5h13.5a1.5 1.5 0 0 0 1.5-1.5v-7.5Z" />
    ),
  },
];

// Desktop Shared-Morph Dropdown Items
const DESKTOP_ANIME_LINKS = [
  {
    title: "Sedang Tayang",
    desc: "Episode rilis musim ini",
    href: "/ongoing",
    icon: (
      <polygon
        points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    title: "Selesai Tayang",
    desc: "Tamat siap maraton",
    href: "/completed",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    ),
  },
  {
    title: "Jadwal Rilis",
    desc: "Kalender tayang harian",
    href: "/schedule",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    ),
  },
  {
    title: "Daftar Genre",
    desc: "Eksplorasi kategori",
    href: "/genre",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
      />
    ),
  },
];

const DESKTOP_KOMIK_LINKS = [
  {
    title: "Update Terbaru",
    desc: "Chapter rilis hari ini",
    href: "/komik/latest",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    ),
  },
  {
    title: "Komik Populer",
    desc: "Paling banyak dibaca",
    href: "/komik/popular",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"
      />
    ),
  },
  {
    title: "Daftar Genre",
    desc: "Telusuri per kategori",
    href: "/komik/genres",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
      />
    ),
  },
  {
    title: "Filter Lanjutan",
    desc: "Format, status & genre",
    href: "/komik/advanced-search",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
      />
    ),
  },
];

const DESKTOP_KOMIK_FORMATS = [
  { label: "Manhwa Korea", href: "/komik/advanced-search?format=manhwa" },
  { label: "Manhua China", href: "/komik/advanced-search?format=manhua" },
  { label: "Manga Jepang", href: "/komik/advanced-search?format=manga" },
];

// 11 Route Tiles + Profil/Masuk = 12 Tile (Grid 4x3 simetris mobile)
const MORPH_NAV_TILES = [
  {
    label: "Ongoing",
    href: "/ongoing",
    icon: (
      <polygon
        points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    label: "Tamat",
    href: "/completed",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    ),
  },
  {
    label: "Jadwal",
    href: "/schedule",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    ),
  },
  {
    label: "G. Anime",
    href: "/genre",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
      />
    ),
  },
  {
    label: "Terbaru",
    href: "/komik/latest",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    ),
  },
  {
    label: "Populer",
    href: "/komik/popular",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"
      />
    ),
  },
  {
    label: "G. Komik",
    href: "/komik/genres",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
      />
    ),
  },
  {
    label: "Filter",
    href: "/komik/advanced-search",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
      />
    ),
  },
  {
    label: "Simpan",
    href: "/bookmark",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
      />
    ),
  },
  {
    label: "Panduan",
    href: "/guide",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    ),
  },
  {
    label: "Lapor",
    href: "/report",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
      />
    ),
  },
];

const COLLAPSED_DOCK_HEIGHT = 56;
const INNER_TRACK_HEIGHT = 48;
const ANIME_PANEL_WIDTH = 388;
const KOMIK_PANEL_WIDTH = 424;

function statusDotClass(bucket) {
  if (bucket.limited || bucket.cooldownMs > 0) return "bg-accent";
  if (bucket.warn) return "bg-amber-500";
  return "bg-emerald-500";
}

export default function Navbar() {
  const [isDockExpanded, setIsDockExpanded] = useState(false);
  const [isMorphing, setIsMorphing] = useState(false);
  const [expandedHeight, setExpandedHeight] = useState(304);
  const [btnFlash, setBtnFlash] = useState(false);
  const [user, setUser] = useState(null);

  // Desktop Capsule & Shared-Morph Dropdown State
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, opacity: 0 });
  const [hoveredDesktopNav, setHoveredDesktopNav] = useState(null);
  const [openMenu, setOpenMenu] = useState(null); // "anime" | "komik" | null
  const [lastMenu, setLastMenu] = useState("anime");
  const [dropdownGeom, setDropdownGeom] = useState({
    x: 0,
    width: ANIME_PANEL_WIDTH,
    height: 196,
  });

  // iOS 27 Liquid Glass Optical Magnifier State (Mobile)
  const [isHoldingDock, setIsHoldingDock] = useState(false);
  const [trackWidth, setTrackWidth] = useState(0);
  const [optimisticTab, setOptimisticTab] = useState(null);

  const [isNavVisible, setIsNavVisible] = useState(true);
  const lastScrollY = useRef(0);

  const menuContainerRef = useRef(null);
  const homeRef = useRef(null);
  const animeRef = useRef(null);
  const komikRef = useRef(null);
  const scheduleRef = useRef(null);
  const animePanelRef = useRef(null);
  const komikPanelRef = useRef(null);
  const closeMenuTimerRef = useRef(null);

  const mobileTrackRef = useRef(null);
  const baseIconsRef = useRef(null);
  const lensPosRef = useRef(null);
  const innerMagnifiedTrackRef = useRef(null);
  const isHoldingRef = useRef(false);
  const trackWidthRef = useRef(0);

  const springRef = useRef({
    x: 0,
    vx: 0,
    targetX: 0,
    visible: false,
    dragging: false,
    rafId: null,
    lastTs: 0,
  });

  const gridContentRef = useRef(null);
  const gestureRef = useRef(null);
  const gridSwipeRef = useRef(null);
  const holdTimerRef = useRef(null);
  const flashTimerRef = useRef(null);
  const morphTimerRef = useRef(null);

  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const rateUsage = useRateLimitUsage();

  const measureGridHeight = useCallback(() => {
    if (gridContentRef.current) {
      const h = gridContentRef.current.scrollHeight;
      if (h > COLLAPSED_DOCK_HEIGHT) setExpandedHeight(h);
    }
  }, []);

  useEffect(() => {
    measureGridHeight();
    window.addEventListener("resize", measureGridHeight);
    return () => window.removeEventListener("resize", measureGridHeight);
  }, [measureGridHeight, isDockExpanded, user]);

  useEffect(() => {
    const el = mobileTrackRef.current;
    if (!el) return;

    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) {
        trackWidthRef.current = w;
        setTrackWidth(w);
      }
    };

    update();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (isDockExpanded) return;

      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY.current;

      if (Math.abs(delta) < 6 && currentScrollY > 72) return;

      if (delta > 0 && currentScrollY > 72) {
        setIsNavVisible(false);
        setOpenMenu(null);
      } else if (delta < 0 || currentScrollY <= 72) {
        setIsNavVisible(true);
      }
      lastScrollY.current = currentScrollY;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isDockExpanded]);

  useEffect(() => {
    if (!isDockExpanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsDockExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      lastScrollY.current = window.scrollY;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isDockExpanded]);

  useEffect(() => {
    if (!openMenu) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openMenu]);

  useEffect(() => {
    setIsDockExpanded(false);
    setOptimisticTab(null);
    setHoveredDesktopNav(null);
    setOpenMenu(null);
    isHoldingRef.current = false;
    springRef.current.dragging = false;
    setIsHoldingDock(false);
  }, [pathname]);

  useEffect(() => {
    const springState = springRef.current;
    return () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      if (morphTimerRef.current) clearTimeout(morphTimerRef.current);
      if (closeMenuTimerRef.current) clearTimeout(closeMenuTimerRef.current);
      if (springState.rafId) cancelAnimationFrame(springState.rafId);
    };
  }, []);

  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setUser(session?.user || null);
    };
    checkUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user || null);
      },
    );
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [supabase.auth]);

  const triggerDockToggle = useCallback(
    (forceState) => {
      measureGridHeight();
      setBtnFlash(true);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      flashTimerRef.current = setTimeout(() => setBtnFlash(false), 180);

      setIsMorphing(true);
      if (morphTimerRef.current) clearTimeout(morphTimerRef.current);
      morphTimerRef.current = setTimeout(() => setIsMorphing(false), 430);

      setIsDockExpanded((prev) =>
        typeof forceState === "boolean" ? forceState : !prev,
      );
    },
    [measureGridHeight],
  );

  const getFirstName = (fullName, email) => {
    if (fullName) return fullName.split(" ")[0];
    if (email) return email.split("@")[0];
    return "User";
  };

  const isHomeSection = pathname === "/";
  const isScheduleSection = pathname.startsWith("/schedule");
  const isAnimeSection = [
    "/ongoing",
    "/completed",
    "/genre",
    "/anime",
    "/episode",
    "/batch",
  ].some((p) => pathname.startsWith(p));
  const isKomikSection = pathname.startsWith("/komik");

  const activeMobileTab = isHomeSection
    ? "Beranda"
    : isAnimeSection
      ? "Anime"
      : isKomikSection
        ? "Komik"
        : isScheduleSection
          ? "Jadwal"
          : null;

  const restingTab = optimisticTab || activeMobileTab;
  const activeTabIndex = MOBILE_TABS.findIndex((t) => t.label === restingTab);

  // Sinkronisasi posisi lensa + counter-translate inner magnified track + mask layer dasar dalam 1 frame (Mobile)
  const applyLensFrame = useCallback((x, visible) => {
    const w = trackWidthRef.current;
    const lensPos = lensPosRef.current;
    const innerTrack = innerMagnifiedTrackRef.current;
    const baseIcons = baseIconsRef.current;

    if (!lensPos || !innerTrack || !baseIcons || w <= 0) return;

    if (!visible) {
      lensPos.style.opacity = "0";
      baseIcons.style.maskImage = "none";
      baseIcons.style.webkitMaskImage = "none";
      return;
    }

    const slotW = w / MOBILE_TABS.length;
    const centerX = x + slotW / 2;

    lensPos.style.opacity = "1";
    lensPos.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    innerTrack.style.transform = `translate3d(${(-centerX).toFixed(2)}px, 0, 0)`;

    const holding = isHoldingRef.current;
    const bleed = holding ? 3 : -2;
    const feather = holding ? 6 : 2;
    const cutL = x - bleed;
    const cutR = x + slotW + bleed;
    const maskStr = `linear-gradient(to right, black ${Math.max(0, cutL - feather).toFixed(1)}px, transparent ${(cutL + feather).toFixed(1)}px, transparent ${(cutR - feather).toFixed(1)}px, black ${(cutR + feather).toFixed(1)}px)`;
    baseIcons.style.maskImage = maskStr;
    baseIcons.style.webkitMaskImage = maskStr;
  }, []);

  const startSpringTo = useCallback(
    (targetX, immediate = false) => {
      const s = springRef.current;
      s.targetX = targetX;
      s.visible = true;

      if (immediate) {
        if (s.rafId) {
          cancelAnimationFrame(s.rafId);
          s.rafId = null;
        }
        s.x = targetX;
        s.vx = 0;
        applyLensFrame(s.x, true);
        return;
      }

      if (s.rafId) return;
      s.lastTs = performance.now();

      const tick = (now) => {
        const dt = Math.min(0.032, Math.max(0.004, (now - s.lastTs) / 1000));
        s.lastTs = now;

        if (s.dragging) {
          const diff = s.targetX - s.x;
          s.x += diff * Math.min(1, dt * 42);
          s.vx = diff * 12;
          applyLensFrame(s.x, true);
          s.rafId = requestAnimationFrame(tick);
          return;
        }

        const stiffness = 340;
        const damping = 27;
        const force = (s.targetX - s.x) * stiffness;
        const accel = force - s.vx * damping;
        s.vx += accel * dt;
        s.x += s.vx * dt;

        applyLensFrame(s.x, true);

        if (Math.abs(s.targetX - s.x) < 0.15 && Math.abs(s.vx) < 1.5) {
          s.x = s.targetX;
          s.vx = 0;
          applyLensFrame(s.x, true);
          s.rafId = null;
          return;
        }

        s.rafId = requestAnimationFrame(tick);
      };

      s.rafId = requestAnimationFrame(tick);
    },
    [applyLensFrame],
  );

  useEffect(() => {
    const s = springRef.current;
    if (trackWidth <= 0 || s.dragging) return;

    if (activeTabIndex === -1) {
      if (s.rafId) {
        cancelAnimationFrame(s.rafId);
        s.rafId = null;
      }
      s.visible = false;
      applyLensFrame(0, false);
      return;
    }

    const slotW = trackWidth / MOBILE_TABS.length;
    const targetX = activeTabIndex * slotW;
    const wasHidden = !s.visible;
    startSpringTo(targetX, wasHidden);
  }, [
    activeTabIndex,
    trackWidth,
    isHoldingDock,
    startSpringTo,
    applyLensFrame,
  ]);

  const calcPointerTarget = useCallback((clientX) => {
    const track = mobileTrackRef.current;
    if (!track) return null;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return null;

    const count = MOBILE_TABS.length;
    const slotW = rect.width / count;
    const rawX = clientX - rect.left - slotW / 2;
    const maxX = rect.width - slotW;

    let x = rawX;
    if (rawX < 0) {
      x = Math.max(-7, rawX * 0.2);
    } else if (rawX > maxX) {
      x = Math.min(maxX + 7, maxX + (rawX - maxX) * 0.2);
    }

    const rawIdx = Math.floor((clientX - rect.left) / slotW);
    const tabIdx = Math.max(0, Math.min(count - 1, rawIdx));

    return {
      x,
      tabIdx,
      tabLabel: MOBILE_TABS[tabIdx].label,
    };
  }, []);

  const navigateToTab = useCallback(
    (label) => {
      const targetObj = MOBILE_TABS.find((t) => t.label === label);
      if (!targetObj) return;
      setIsDockExpanded(false);
      if (label !== activeMobileTab || pathname !== targetObj.href) {
        setOptimisticTab(label);
        router.push(targetObj.href);
      } else {
        setOptimisticTab(null);
      }
    },
    [activeMobileTab, pathname, router],
  );

  const handleTabsPointerDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;

    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
    }

    const initial = calcPointerTarget(e.clientX);
    const startTab = initial?.tabLabel || null;

    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTab,
      activeScrub: startTab,
      mode: "pending",
    };

    if (startTab) {
      const targetObj = MOBILE_TABS.find((t) => t.label === startTab);
      if (targetObj) router.prefetch(targetObj.href);
    }

    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      if (gestureRef.current?.mode === "pending") {
        gestureRef.current.mode = "scrub";
        isHoldingRef.current = true;
        springRef.current.dragging = true;
        setIsHoldingDock(true);

        if (initial) {
          const slotW = trackWidthRef.current / MOBILE_TABS.length;
          const snapX = initial.tabIdx * slotW;
          const wasHidden = !springRef.current.visible;
          startSpringTo(snapX, wasHidden);
        }
      }
    }, 65);
  };

  const handleTabsPointerMove = (e) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (
      (g.mode === "pending" || g.mode === "scrub") &&
      dy <= -24 &&
      absY > absX * 1.25
    ) {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      g.mode = "swipe-open";
      isHoldingRef.current = false;
      springRef.current.dragging = false;
      setIsHoldingDock(false);
      triggerDockToggle(true);
      return;
    }

    if (g.mode === "pending" && absX >= 5 && absX >= absY) {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      g.mode = "scrub";
      isHoldingRef.current = true;
      springRef.current.dragging = true;
      setIsHoldingDock(true);
    }

    if (g.mode === "scrub") {
      const pos = calcPointerTarget(e.clientX);
      if (pos) {
        const wasHidden = !springRef.current.visible;
        startSpringTo(pos.x, wasHidden);

        if (pos.tabLabel !== g.activeScrub) {
          g.activeScrub = pos.tabLabel;
          const targetObj = MOBILE_TABS.find((t) => t.label === pos.tabLabel);
          if (targetObj) router.prefetch(targetObj.href);
        }
      }
    }
  };

  const finishTabsGesture = (e, shouldAct) => {
    const g = gestureRef.current;
    if (!g) return;

    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    if (e.currentTarget.releasePointerCapture) {
      try {
        e.currentTarget.releasePointerCapture(g.pointerId);
      } catch {}
    }

    const finalMode = g.mode;
    const tappedTab = g.startTab;
    const finalScrub = g.activeScrub;
    gestureRef.current = null;

    isHoldingRef.current = false;
    springRef.current.dragging = false;
    setIsHoldingDock(false);

    if (!shouldAct || finalMode === "swipe-open") {
      if (activeTabIndex !== -1 && trackWidthRef.current > 0) {
        const slotW = trackWidthRef.current / MOBILE_TABS.length;
        startSpringTo(activeTabIndex * slotW, false);
      } else {
        springRef.current.visible = false;
        applyLensFrame(0, false);
      }
      return;
    }

    const chosenLabel =
      finalMode === "scrub" && finalScrub
        ? finalScrub
        : finalMode === "pending" && tappedTab
          ? tappedTab
          : null;

    if (chosenLabel) {
      const chosenIdx = MOBILE_TABS.findIndex((t) => t.label === chosenLabel);
      if (chosenIdx !== -1 && trackWidthRef.current > 0) {
        const slotW = trackWidthRef.current / MOBILE_TABS.length;
        startSpringTo(chosenIdx * slotW, false);
      }
      navigateToTab(chosenLabel);
    }
  };

  const handleGridTouchStart = (e) => {
    gridSwipeRef.current = e.touches[0]?.clientY ?? null;
  };
  const handleGridTouchEnd = (e) => {
    if (gridSwipeRef.current === null) return;
    const dy = (e.changedTouches[0]?.clientY ?? 0) - gridSwipeRef.current;
    gridSwipeRef.current = null;
    if (dy > 38) triggerDockToggle(false);
  };

  // --- DESKTOP CAPSULE & SHARED-MORPH DROPDOWN CONTROLLERS ---
  const movePillToActive = useCallback(() => {
    setHoveredDesktopNav(null);
    let activeRef = null;
    if (isHomeSection) activeRef = homeRef.current;
    else if (isAnimeSection) activeRef = animeRef.current;
    else if (isKomikSection) activeRef = komikRef.current;
    else if (isScheduleSection) activeRef = scheduleRef.current;

    if (activeRef) {
      setPillStyle({
        left: activeRef.offsetLeft,
        width: activeRef.offsetWidth,
        opacity: 1,
      });
    } else {
      setPillStyle((prev) => ({ ...prev, opacity: 0 }));
    }
  }, [isHomeSection, isAnimeSection, isKomikSection, isScheduleSection]);

  useEffect(() => {
    const raf = requestAnimationFrame(movePillToActive);
    const timer = setTimeout(movePillToActive, 90);
    window.addEventListener("resize", movePillToActive);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener("resize", movePillToActive);
    };
  }, [movePillToActive]);

  const cancelCloseMenu = useCallback(() => {
    if (closeMenuTimerRef.current) {
      clearTimeout(closeMenuTimerRef.current);
      closeMenuTimerRef.current = null;
    }
  }, []);

  const scheduleCloseMenu = useCallback(() => {
    cancelCloseMenu();
    closeMenuTimerRef.current = setTimeout(() => {
      setOpenMenu(null);
      movePillToActive();
    }, 130);
  }, [cancelCloseMenu, movePillToActive]);

  const updateDropdownGeometry = useCallback((menuKey) => {
    const triggerEl = menuKey === "anime" ? animeRef.current : komikRef.current;
    const panelEl =
      menuKey === "anime" ? animePanelRef.current : komikPanelRef.current;
    const width = menuKey === "anime" ? ANIME_PANEL_WIDTH : KOMIK_PANEL_WIDTH;
    const height = panelEl?.offsetHeight || (menuKey === "anime" ? 196 : 244);

    let x = 0;
    if (triggerEl) {
      const triggerCenter = triggerEl.offsetLeft + triggerEl.offsetWidth / 2;
      x = Math.round(triggerCenter - width / 2);
    }

    setDropdownGeom({ x, width, height });
  }, []);

  const handleDesktopNavEnter = (key, el) => {
    cancelCloseMenu();
    setHoveredDesktopNav(key);
    if (el) {
      setPillStyle({
        left: el.offsetLeft,
        width: el.offsetWidth,
        opacity: 1,
      });
    }
    if (key === "anime" || key === "komik") {
      setLastMenu(key);
      setOpenMenu(key);
      updateDropdownGeometry(key);
    } else {
      setOpenMenu(null);
    }
  };

  const handleDesktopTriggerClick = (key, el) => {
    cancelCloseMenu();
    if (openMenu === key) {
      setOpenMenu(null);
      return;
    }
    handleDesktopNavEnter(key, el);
  };

  const closeDesktopMenuNow = () => {
    cancelCloseMenu();
    setOpenMenu(null);
    movePillToActive();
  };

  const displayMenu = openMenu || lastMenu;
  const clipMorphContainer = isDockExpanded || isMorphing;

  const isPillOn = (key) => {
    if (hoveredDesktopNav) return hoveredDesktopNav === key;
    if (key === "home") return isHomeSection;
    if (key === "anime") return isAnimeSection;
    if (key === "komik") return isKomikSection;
    if (key === "schedule") return isScheduleSection;
    return false;
  };

  return (
    <>
      {/* TOP BAR — Desktop: Clean Hairline + Shared-Morph Popover | Mobile: Bersih */}
      <nav
        className={`w-full sticky z-[45] transition-transform duration-300 ease-out ${
          isNavVisible
            ? "top-0 translate-y-0"
            : "top-0 -translate-y-full pointer-events-none"
        }`}
      >
        <div className="relative bg-canvas/85 dark:bg-[#120D10]/85 backdrop-blur-xl border-b border-subtle/80 dark:border-[#2A2025]/85 pt-[env(safe-area-inset-top)]">
          <div className="container mx-auto px-4 md:px-8 max-w-[1400px] h-14 md:h-[68px] flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] gap-2 lg:gap-4">
            {/* KIRI: LOGO */}
            <div className="flex items-center justify-start min-w-0">
              <Link
                href="/"
                prefetch={false}
                className="flex items-center gap-2 shrink-0 group"
              >
                <Image
                  src="/img/logo.svg"
                  alt="MangNime"
                  width={132}
                  height={34}
                  priority
                  className="h-7 md:h-8 w-auto object-contain brightness-0 opacity-90 dark:brightness-100 dark:opacity-100 transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </Link>
            </div>

            {/* TENGAH (DESKTOP): QUIET TONAL CAPSULE + SHARED MORPHING DROPDOWN */}
            <div
              ref={menuContainerRef}
              onMouseEnter={cancelCloseMenu}
              onMouseLeave={scheduleCloseMenu}
              className="hidden lg:flex items-center justify-self-center gap-0.5 p-1 rounded-full bg-[#F5E9EC]/85 dark:bg-[#1A1418]/90 border border-[#E5D4D8] dark:border-[#2C2227] shadow-[0_2px_10px_-4px_rgba(102,58,72,0.12)] dark:shadow-[0_6px_18px_-8px_rgba(0,0,0,0.65)] relative"
            >
              {/* BORDERLESS TONAL SLIDING PILL (Nol garis dobel / rim bertumpuk) */}
              <div
                aria-hidden="true"
                className="absolute top-1 bottom-1 rounded-full bg-[#FDFAFA] dark:bg-[#2C2127] shadow-[0_2px_8px_-2px_rgba(102,58,72,0.16)] dark:shadow-[0_2px_10px_-2px_rgba(0,0,0,0.45)] transition-[left,width,opacity] duration-300 ease-[cubic-bezier(0.22,1.15,0.36,1)] z-0 pointer-events-none"
                style={{
                  left: pillStyle.left,
                  width: pillStyle.width,
                  opacity: pillStyle.opacity,
                }}
              />

              {/* 1. BERANDA */}
              <Link
                href="/"
                prefetch={false}
                ref={homeRef}
                onMouseEnter={(e) =>
                  handleDesktopNavEnter("home", e.currentTarget)
                }
                className={`relative z-10 px-4 py-1.5 rounded-full text-xs font-bold transition-colors duration-200 ${
                  isHomeSection && isPillOn("home")
                    ? "text-accent"
                    : isPillOn("home")
                      ? "text-ink"
                      : isHomeSection
                        ? "text-ink/85"
                        : "text-muted hover:text-ink"
                }`}
              >
                Beranda
                {isHomeSection && !isPillOn("home") && (
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-accent" />
                )}
              </Link>

              {/* 2. ANIME TRIGGER */}
              <button
                ref={animeRef}
                type="button"
                aria-expanded={openMenu === "anime"}
                onMouseEnter={(e) =>
                  handleDesktopNavEnter("anime", e.currentTarget)
                }
                onClick={(e) =>
                  handleDesktopTriggerClick("anime", e.currentTarget)
                }
                className={`relative z-10 flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-colors duration-200 ${
                  isAnimeSection && isPillOn("anime")
                    ? "text-accent"
                    : isPillOn("anime")
                      ? "text-ink"
                      : isAnimeSection
                        ? "text-ink/85"
                        : "text-muted hover:text-ink"
                }`}
              >
                <span>Anime</span>
                <svg
                  className={`w-3 h-3 opacity-60 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    openMenu === "anime"
                      ? "rotate-180 opacity-100 text-accent"
                      : "rotate-0"
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.4}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
                {isAnimeSection && !isPillOn("anime") && (
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-accent" />
                )}
              </button>

              {/* 3. KOMIK TRIGGER */}
              <button
                ref={komikRef}
                type="button"
                aria-expanded={openMenu === "komik"}
                onMouseEnter={(e) =>
                  handleDesktopNavEnter("komik", e.currentTarget)
                }
                onClick={(e) =>
                  handleDesktopTriggerClick("komik", e.currentTarget)
                }
                className={`relative z-10 flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-colors duration-200 ${
                  isKomikSection && isPillOn("komik")
                    ? "text-accent"
                    : isPillOn("komik")
                      ? "text-ink"
                      : isKomikSection
                        ? "text-ink/85"
                        : "text-muted hover:text-ink"
                }`}
              >
                <span>Komik</span>
                <svg
                  className={`w-3 h-3 opacity-60 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    openMenu === "komik"
                      ? "rotate-180 opacity-100 text-accent"
                      : "rotate-0"
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.4}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
                {isKomikSection && !isPillOn("komik") && (
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-accent" />
                )}
              </button>

              {/* 4. JADWAL */}
              <Link
                href="/schedule"
                prefetch={false}
                ref={scheduleRef}
                onMouseEnter={(e) =>
                  handleDesktopNavEnter("schedule", e.currentTarget)
                }
                className={`relative z-10 px-4 py-1.5 rounded-full text-xs font-bold transition-colors duration-200 ${
                  isScheduleSection && isPillOn("schedule")
                    ? "text-accent"
                    : isPillOn("schedule")
                      ? "text-ink"
                      : isScheduleSection
                        ? "text-ink/85"
                        : "text-muted hover:text-ink"
                }`}
              >
                Jadwal
                {isScheduleSection && !isPillOn("schedule") && (
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-accent" />
                )}
              </Link>

              {/* SHARED-MORPH POPOVER STAGE (Meluncur & merubah ukuran mulus antara Anime <-> Komik) */}
              <div
                aria-hidden={!openMenu}
                inert={!openMenu}
                onMouseEnter={openMenu ? cancelCloseMenu : undefined}
                onMouseLeave={openMenu ? scheduleCloseMenu : undefined}
                className={`absolute top-full left-0 pt-3 z-50 ${
                  openMenu ? "pointer-events-auto" : "pointer-events-none"
                }`}
              >
                <div
                  style={{
                    width: `${dropdownGeom.width}px`,
                    height: `${dropdownGeom.height}px`,
                    transform: openMenu
                      ? `translate3d(${dropdownGeom.x}px, 0px, 0) scale(1)`
                      : `translate3d(${dropdownGeom.x}px, -8px, 0) scale(0.96)`,
                  }}
                  className={`relative rounded-[22px] overflow-hidden bg-[#FDFAFA]/95 dark:bg-[#191317]/95 backdrop-blur-2xl border border-[#E5D4D8] dark:border-[#32262C] shadow-[0_20px_48px_-14px_rgba(102,58,72,0.20)] dark:shadow-[0_24px_56px_-12px_rgba(0,0,0,0.85)] will-change-transform transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    openMenu ? "opacity-100" : "opacity-0"
                  }`}
                >
                  {/* PANEL 1: ANIME CONTENT (Slide & Blur Crossfade) */}
                  <div
                    ref={animePanelRef}
                    style={{ width: `${ANIME_PANEL_WIDTH}px` }}
                    className={`absolute top-0 left-0 p-3.5 space-y-2.5 transition-[opacity,transform,filter] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      displayMenu === "anime"
                        ? `opacity-100 translate-x-0 blur-0 ${
                            openMenu
                              ? "pointer-events-auto"
                              : "pointer-events-none"
                          }`
                        : "opacity-0 -translate-x-5 blur-[4px] pointer-events-none"
                    }`}
                  >
                    <div className="flex items-center justify-between px-2 pb-2 border-b border-subtle/80 dark:border-[#2B2126]">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
                        01 // Katalog Anime
                      </span>
                      <Link
                        href="/search?tab=anime"
                        prefetch={false}
                        onClick={closeDesktopMenuNow}
                        className="text-[11px] font-bold text-muted hover:text-accent transition-colors"
                      >
                        Cari Anime &rarr;
                      </Link>
                    </div>

                    <div className="grid grid-cols-2 gap-1">
                      {DESKTOP_ANIME_LINKS.map((item) => {
                        const isItemActive = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            prefetch={false}
                            onClick={closeDesktopMenuNow}
                            className={`group/item flex items-center gap-3 p-2.5 rounded-2xl transition-colors duration-200 ${
                              isItemActive
                                ? "bg-accent/10"
                                : "hover:bg-[#F5E9EC]/80 dark:hover:bg-[#241C21]"
                            }`}
                          >
                            <span
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-200 ${
                                isItemActive
                                  ? "bg-accent text-accent-ink"
                                  : "bg-[#F5E9EC] dark:bg-[#241B20] text-ink/75 group-hover/item:bg-accent/15 group-hover/item:text-accent"
                              }`}
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={1.9}
                              >
                                {item.icon}
                              </svg>
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`text-xs font-bold leading-tight transition-colors ${
                                  isItemActive
                                    ? "text-accent"
                                    : "text-ink group-hover/item:text-accent"
                                }`}
                              >
                                {item.title}
                              </div>
                              <div className="text-[11px] text-muted mt-0.5 truncate">
                                {item.desc}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  {/* PANEL 2: KOMIK CONTENT (Slide & Blur Crossfade) */}
                  <div
                    ref={komikPanelRef}
                    style={{ width: `${KOMIK_PANEL_WIDTH}px` }}
                    className={`absolute top-0 left-0 p-3.5 space-y-2.5 transition-[opacity,transform,filter] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      displayMenu === "komik"
                        ? `opacity-100 translate-x-0 blur-0 ${
                            openMenu
                              ? "pointer-events-auto"
                              : "pointer-events-none"
                          }`
                        : "opacity-0 translate-x-5 blur-[4px] pointer-events-none"
                    }`}
                  >
                    <div className="flex items-center justify-between px-2 pb-2 border-b border-subtle/80 dark:border-[#2B2126]">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
                        02 // Ruang Baca Komik
                      </span>
                      <Link
                        href="/search?tab=komik"
                        prefetch={false}
                        onClick={closeDesktopMenuNow}
                        className="text-[11px] font-bold text-muted hover:text-accent transition-colors"
                      >
                        Cari Komik &rarr;
                      </Link>
                    </div>

                    <div className="grid grid-cols-2 gap-1">
                      {DESKTOP_KOMIK_LINKS.map((item) => {
                        const isItemActive = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            prefetch={false}
                            onClick={closeDesktopMenuNow}
                            className={`group/item flex items-center gap-3 p-2.5 rounded-2xl transition-colors duration-200 ${
                              isItemActive
                                ? "bg-accent/10"
                                : "hover:bg-[#F5E9EC]/80 dark:hover:bg-[#241C21]"
                            }`}
                          >
                            <span
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-200 ${
                                isItemActive
                                  ? "bg-accent text-accent-ink"
                                  : "bg-[#F5E9EC] dark:bg-[#241B20] text-ink/75 group-hover/item:bg-accent/15 group-hover/item:text-accent"
                              }`}
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={1.9}
                              >
                                {item.icon}
                              </svg>
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`text-xs font-bold leading-tight transition-colors ${
                                  isItemActive
                                    ? "text-accent"
                                    : "text-ink group-hover/item:text-accent"
                                }`}
                              >
                                {item.title}
                              </div>
                              <div className="text-[11px] text-muted mt-0.5 truncate">
                                {item.desc}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>

                    {/* Format Quick Chips (borderless tonal chips) */}
                    <div className="pt-2 border-t border-subtle/80 dark:border-[#2B2126] flex items-center justify-between gap-2 px-1">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted shrink-0">
                        Format
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        {DESKTOP_KOMIK_FORMATS.map((fmt) => (
                          <Link
                            key={fmt.href}
                            href={fmt.href}
                            prefetch={false}
                            onClick={closeDesktopMenuNow}
                            className="px-3 py-1 rounded-full bg-[#F5E9EC] dark:bg-[#241B20] hover:bg-tint dark:hover:bg-[#2F242A] text-[11px] font-bold text-ink/90 hover:text-accent transition-colors"
                          >
                            {fmt.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* KANAN (DESKTOP): QUIET TONAL TOOLBAR (Tanpa rim putih keras) */}
            <div className="hidden lg:flex items-center justify-end gap-2 shrink-0">
              <SearchBar variant="desktop" />
              <RateLimitMeter variant="compact" />

              <span
                aria-hidden="true"
                className="w-px h-4 bg-subtle/90 dark:bg-[#2E2329] mx-0.5"
              />

              <div className="flex items-center gap-1">
                <ThemeToggle />

                <Link
                  href="/bookmark"
                  prefetch={false}
                  className={`w-9 h-9 flex items-center justify-center rounded-full transition-all active:scale-90 shrink-0 ${
                    pathname === "/bookmark"
                      ? "bg-accent/15 text-accent"
                      : "hover:bg-tint/80 dark:hover:bg-[#241C21] text-ink/80 hover:text-ink"
                  }`}
                  title="Koleksi Tersimpan"
                  aria-label="Koleksi Tersimpan"
                >
                  <svg
                    className="w-[17px] h-[17px]"
                    fill={pathname === "/bookmark" ? "currentColor" : "none"}
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.9}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
                    />
                  </svg>
                </Link>
              </div>

              {user ? (
                <Link
                  href="/profile"
                  prefetch={false}
                  className={`h-9 flex items-center gap-2 rounded-full pr-3.5 pl-1 border transition-all active:scale-95 ${
                    pathname === "/profile"
                      ? "bg-accent/15 border-accent/35 text-accent"
                      : "bg-[#FDFAFA]/80 dark:bg-[#1B1418]/90 hover:bg-tint dark:hover:bg-[#261D22] border-[#E5D4D8] dark:border-[#2C2227] text-ink"
                  }`}
                >
                  <div className="w-7 h-7 rounded-full overflow-hidden shrink-0">
                    <Image
                      src={
                        user.user_metadata?.avatar_url ||
                        "https://placehold.co/100x100/F8E8EA/1F161A?text=U"
                      }
                      alt="Profile"
                      width={28}
                      height={28}
                      unoptimized
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-xs font-bold truncate max-w-[82px]">
                    {getFirstName(user.user_metadata?.full_name, user.email)}
                  </span>
                </Link>
              ) : (
                <Link
                  href={`/login?next=${encodeURIComponent(pathname)}`}
                  prefetch={false}
                  className="h-9 px-4 inline-flex items-center justify-center bg-accent text-accent-ink hover:opacity-90 text-xs font-bold rounded-full shadow-vogue-blush transition-all active:scale-95 shrink-0"
                >
                  Masuk
                </Link>
              )}
            </div>

            {/* KANAN (MOBILE): BERSIH — SEARCH & THEME TOGGLE */}
            <div className="flex lg:hidden items-center gap-1 shrink-0">
              <SearchBar variant="mobile" />
              <ThemeToggle />
            </div>
          </div>
        </div>
      </nav>

      {/* SCROLL-EDGE SOFTENING SCRIM (MOBILE) */}
      <div
        aria-hidden="true"
        className="lg:hidden pointer-events-none fixed bottom-0 inset-x-0 h-20 z-[42] bg-gradient-to-t from-canvas/80 via-canvas/30 to-transparent"
      />

      {/* BACKDROP SAAT SPLIT DOCK DI-MORPH TERBUKA (MOBILE) */}
      <div
        onClick={() => triggerDockToggle(false)}
        aria-hidden="true"
        className={`lg:hidden fixed inset-0 z-[50] bg-ink/25 dark:bg-black/65 backdrop-blur-[3px] transition-opacity duration-300 ${
          isDockExpanded
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      />

      {/* MOBILE iOS 27 LIQUID GLASS TAB BAR + TRAILING MORPH ACTION BUTTON (UNCHANGED) */}
      <div className="lg:hidden fixed bottom-[max(0.85rem,env(safe-area-inset-bottom))] left-3 right-3 z-[55] flex justify-center pointer-events-none">
        <div className="flex items-end justify-center gap-2.5 w-full max-w-[380px]">
          {/* KIRI: LIQUID GLASS TAB BAR */}
          <div
            style={{
              height: isDockExpanded
                ? `${expandedHeight}px`
                : `${COLLAPSED_DOCK_HEIGHT}px`,
            }}
            className={`pointer-events-auto relative flex-1 min-w-0 transition-[height] duration-[400ms] ease-[cubic-bezier(0.22,1.08,0.36,1)] ${
              isHoldingDock ? "z-20" : "z-10"
            } ${
              clipMorphContainer
                ? "overflow-hidden rounded-[28px]"
                : "overflow-visible"
            }`}
          >
            {/* DOCK SURFACE LAYER */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 z-0 rounded-[28px] border transition-[background-color,border-color,box-shadow] duration-300 ease-out ${
                isDockExpanded
                  ? "bg-[#FDFAFA]/95 dark:bg-[#1E171B]/95 backdrop-blur-xl border-[#D9BABF]/75 dark:border-[#523F48]/70 shadow-[0_20px_50px_-12px_rgba(34,23,28,0.28)] dark:shadow-[0_24px_60px_-12px_rgba(5,3,4,0.88)]"
                  : isHoldingDock
                    ? "bg-[#FDFAFA]/60 dark:bg-[#191316]/80 backdrop-blur-xl backdrop-saturate-150 border-white/45 dark:border-white/10 shadow-[0_8px_24px_-6px_rgba(34,23,28,0.14)] dark:shadow-[0_12px_32px_-6px_rgba(5,3,4,0.82)]"
                    : "bg-[#FDFAFA]/65 dark:bg-[#191316]/85 backdrop-blur-xl backdrop-saturate-150 border-white/80 dark:border-white/15 shadow-[0_8px_24px_-6px_rgba(34,23,28,0.16),inset_0_1px_0.5px_rgba(255,255,255,0.85)] dark:shadow-[0_12px_32px_-6px_rgba(5,3,4,0.82),inset_0_1px_0.5px_rgba(255,224,232,0.14),inset_0_-1px_1px_rgba(0,0,0,0.45)]"
              }`}
            />

            {/* LAYER A: DUAL-LAYER OPTICAL MAGNIFYING TAB BAR */}
            <div
              onPointerDown={handleTabsPointerDown}
              onPointerMove={handleTabsPointerMove}
              onPointerUp={(e) => finishTabsGesture(e, true)}
              onPointerCancel={(e) => finishTabsGesture(e, false)}
              onContextMenu={(e) => e.preventDefault()}
              className={`absolute inset-x-0 bottom-0 h-[56px] p-1 z-10 touch-none select-none ${
                isDockExpanded
                  ? "transition-[opacity,transform,filter] duration-150 opacity-0 scale-95 blur-[5px] pointer-events-none"
                  : isMorphing
                    ? "transition-[opacity,transform,filter] duration-300 delay-75 opacity-100 scale-100 blur-0 pointer-events-auto"
                    : "opacity-100 pointer-events-auto"
              }`}
            >
              <div ref={mobileTrackRef} className="relative w-full h-full">
                {/* 1. BASE TAB ROW */}
                <div
                  ref={baseIconsRef}
                  className="relative z-10 w-full h-full grid grid-cols-4 items-center"
                >
                  {MOBILE_TABS.map((tab) => (
                    <button
                      key={tab.label}
                      type="button"
                      aria-label={tab.label}
                      className="h-full flex flex-col items-center justify-center gap-0.5 rounded-full text-[#22171C]/75 dark:text-[#FBF3F5]/65 cursor-pointer"
                    >
                      <svg
                        className="w-[19px] h-[19px] shrink-0"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        {tab.icon}
                      </svg>
                      <span className="text-[9.5px] font-bold leading-none tracking-[-0.01em]">
                        {tab.label}
                      </span>
                    </button>
                  ))}
                </div>

                {/* 2. MOVING LIQUID GLASS LENS + CLIPPED MAGNIFIED TAB LAYER */}
                <div
                  ref={lensPosRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 left-0 w-1/4 z-20 will-change-transform"
                  style={{ opacity: 0 }}
                >
                  <div
                    className={`absolute rounded-full overflow-hidden transition-[top,bottom,left,right,background-color,border-color,box-shadow] ${
                      isHoldingDock
                        ? "duration-200 ease-[cubic-bezier(0.22,1.18,0.36,1)] -top-[10px] -bottom-[10px] -left-[8px] -right-[8px] bg-white/15 dark:bg-white/10 backdrop-blur-[0.5px] backdrop-brightness-105 backdrop-contrast-105 backdrop-saturate-150 border border-white/95 dark:border-[#FFB7C5]/50 shadow-[0_12px_28px_-6px_rgba(34,23,28,0.24),0_2px_8px_-2px_rgba(34,23,28,0.10),inset_0_1.5px_1px_rgba(255,255,255,0.95),inset_0_-1.5px_2px_rgba(207,74,108,0.12),inset_1.5px_0_2px_rgba(162,228,245,0.38),inset_-1.5px_0_2px_rgba(255,183,197,0.38)] dark:shadow-[0_16px_34px_-4px_rgba(5,3,4,0.88),inset_0_1.5px_1px_rgba(255,255,255,0.45),inset_0_-1.5px_2px_rgba(242,120,152,0.25),inset_1.5px_0_2px_rgba(162,228,245,0.28),inset_-1.5px_0_2px_rgba(255,183,197,0.32)]"
                        : "duration-300 ease-[cubic-bezier(0.32,1.3,0.55,1)] inset-0 bg-transparent border border-[#EAD9DC] dark:border-white/20 shadow-[0_2px_10px_rgba(34,23,28,0.14)] dark:shadow-[0_4px_14px_rgba(5,3,4,0.55),inset_0_1px_0.5px_rgba(255,255,255,0.12)]"
                    }`}
                  >
                    <span
                      className={`absolute inset-0 rounded-full bg-[#FDFAFA] dark:bg-[#2D2228] transition-opacity duration-200 ease-out ${
                        isHoldingDock ? "opacity-0" : "opacity-100"
                      }`}
                    />

                    <div className="absolute left-1/2 top-1/2 w-0 h-0">
                      <div
                        className={`transition-transform will-change-transform ${
                          isHoldingDock
                            ? "duration-200 ease-[cubic-bezier(0.22,1.18,0.36,1)] scale-[1.18]"
                            : "duration-300 ease-[cubic-bezier(0.32,1.3,0.55,1)] scale-100"
                        }`}
                      >
                        <div
                          ref={innerMagnifiedTrackRef}
                          style={{
                            width: trackWidth > 0 ? `${trackWidth}px` : "100%",
                            height: `${INNER_TRACK_HEIGHT}px`,
                            top: `${-INNER_TRACK_HEIGHT / 2}px`,
                          }}
                          className="absolute left-0 grid grid-cols-4 items-center will-change-transform"
                        >
                          {MOBILE_TABS.map((tab) => (
                            <div
                              key={tab.label}
                              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-200 ${
                                isHoldingDock
                                  ? "text-[#CF4A6C] dark:text-[#FF96B2]"
                                  : "text-[#CF4A6C] dark:text-[#F27898]"
                              }`}
                            >
                              <svg
                                className="w-[19px] h-[19px] shrink-0"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                              >
                                {tab.icon}
                              </svg>
                              <span className="text-[9.5px] font-bold leading-none tracking-[-0.01em]">
                                {tab.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* LAYER B: 4x3 PURE NAVIGATION GRID + BATAS BUKA PER MENIT */}
            <div
              ref={gridContentRef}
              onTouchStart={handleGridTouchStart}
              onTouchEnd={handleGridTouchEnd}
              className={`absolute inset-x-0 bottom-0 p-3.5 z-20 transition-[opacity,transform,filter] ${
                isDockExpanded
                  ? "visible duration-300 delay-75 opacity-100 scale-100 translate-y-0 blur-0 pointer-events-auto"
                  : isMorphing
                    ? "visible duration-150 opacity-0 scale-[0.92] translate-y-2 blur-[6px] pointer-events-none"
                    : "invisible opacity-0 pointer-events-none"
              }`}
            >
              <div className="grid grid-cols-4 gap-x-1.5 gap-y-2.5">
                {MORPH_NAV_TILES.map((tile, idx) => {
                  const active = pathname === tile.href;
                  return (
                    <Link
                      key={tile.href}
                      href={tile.href}
                      prefetch={false}
                      onClick={() => triggerDockToggle(false)}
                      style={{
                        transitionDelay: isDockExpanded
                          ? `${35 + idx * 14}ms`
                          : "0ms",
                      }}
                      className={`group flex flex-col items-center gap-1.5 py-1 rounded-2xl transition-[opacity,transform] duration-300 ${
                        isDockExpanded
                          ? "opacity-100 translate-y-0"
                          : "opacity-0 translate-y-2"
                      }`}
                    >
                      <span
                        className={`w-11 h-11 rounded-[16px] flex items-center justify-center border transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-active:scale-90 ${
                          active
                            ? "bg-accent border-accent text-accent-ink shadow-vogue-blush"
                            : "bg-[#F5E9EC] dark:bg-[#292025] border-[#EAD9DC] dark:border-[#3A2D33] text-ink group-hover:bg-tint dark:group-hover:bg-[#33272D]"
                        }`}
                      >
                        <svg
                          className="w-[18px] h-[18px]"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.9}
                        >
                          {tile.icon}
                        </svg>
                      </span>
                      <span
                        className={`text-[10px] font-bold leading-none text-center truncate w-full px-0.5 ${
                          active ? "text-accent" : "text-ink/80"
                        }`}
                      >
                        {tile.label}
                      </span>
                    </Link>
                  );
                })}

                {/* Tile 12: Profil / Masuk */}
                <Link
                  href={
                    user
                      ? "/profile"
                      : `/login?next=${encodeURIComponent(pathname)}`
                  }
                  prefetch={false}
                  onClick={() => triggerDockToggle(false)}
                  style={{
                    transitionDelay: isDockExpanded ? "190ms" : "0ms",
                  }}
                  className={`group flex flex-col items-center gap-1.5 py-1 rounded-2xl transition-[opacity,transform] duration-300 ${
                    isDockExpanded
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-2"
                  }`}
                >
                  <span
                    className={`w-11 h-11 rounded-[16px] overflow-hidden flex items-center justify-center border transition-all duration-200 group-active:scale-90 ${
                      pathname === "/profile"
                        ? "border-accent ring-2 ring-accent/35"
                        : "bg-[#F5E9EC] dark:bg-[#292025] border-[#EAD9DC] dark:border-[#3A2D33] text-ink"
                    }`}
                  >
                    {user?.user_metadata?.avatar_url ? (
                      <Image
                        src={user.user_metadata.avatar_url}
                        alt="Profil"
                        width={44}
                        height={44}
                        unoptimized
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <svg
                        className="w-[18px] h-[18px]"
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
                    )}
                  </span>
                  <span
                    className={`text-[10px] font-bold leading-none text-center truncate w-full px-0.5 ${
                      pathname === "/profile" ? "text-accent" : "text-ink/80"
                    }`}
                  >
                    {user
                      ? getFirstName(user.user_metadata?.full_name, user.email)
                      : "Masuk"}
                  </span>
                </Link>
              </div>

              {/* BATAS BUKA HALAMAN PER MENIT */}
              <button
                type="button"
                onClick={() => {
                  triggerDockToggle(false);
                  openRateGuide();
                }}
                style={{
                  transitionDelay: isDockExpanded ? "210ms" : "0ms",
                }}
                className={`mt-3 w-full px-3 py-2 rounded-2xl bg-[#F5E9EC]/85 dark:bg-[#241C20] hover:bg-tint/80 dark:hover:bg-[#2E2429] border border-[#EAD9DC] dark:border-[#362930] flex items-center justify-between gap-2 text-[10px] transition-all duration-300 active:scale-[0.98] ${
                  isDockExpanded
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-2"
                }`}
              >
                <div className="flex flex-col items-start min-w-0">
                  <span className="text-[9.5px] font-semibold text-muted leading-tight">
                    Batas buka / menit
                  </span>
                  <div className="flex items-center gap-2.5 mt-0.5 font-mono font-bold text-ink">
                    <span className="flex items-center gap-1">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${statusDotClass(rateUsage.anime)}`}
                      />
                      Anime {rateUsage.anime.used}/{rateUsage.anime.limit}
                    </span>
                    <span className="flex items-center gap-1">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${statusDotClass(rateUsage.komik)}`}
                      />
                      Komik {rateUsage.komik.used}/{rateUsage.komik.limit}
                    </span>
                  </div>
                </div>
                <span className="font-bold text-accent shrink-0">
                  Info &rarr;
                </span>
              </button>
            </div>
          </div>

          {/* KANAN: TOMBOL BULAT LIQUID GLASS (+ <-> x) */}
          <button
            type="button"
            onClick={() => triggerDockToggle()}
            aria-label={isDockExpanded ? "Tutup Menu" : "Buka Menu Lainnya"}
            aria-expanded={isDockExpanded}
            className={`pointer-events-auto relative shrink-0 w-[56px] h-[56px] rounded-full flex items-center justify-center border overflow-hidden transition-[transform,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-90 ${
              btnFlash ? "scale-[1.1]" : "scale-100"
            } ${
              isDockExpanded
                ? "bg-[#FDFAFA]/95 dark:bg-[#1E171B]/95 backdrop-blur-xl border-[#D9BABF]/75 dark:border-[#523F48]/70 text-ink shadow-gfx-md"
                : "bg-[#FDFAFA]/65 dark:bg-[#191316]/85 backdrop-blur-xl backdrop-saturate-150 border-white/80 dark:border-white/15 text-[#22171C]/85 dark:text-[#FBF3F5]/85 shadow-[0_8px_24px_-6px_rgba(34,23,28,0.16),inset_0_1px_0.5px_rgba(255,255,255,0.85)] dark:shadow-[0_12px_32px_-6px_rgba(5,3,4,0.82),inset_0_1px_0.5px_rgba(255,224,232,0.14),inset_0_-1px_1px_rgba(0,0,0,0.45)]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 rounded-full bg-white transition-opacity duration-300 ${
                btnFlash ? "opacity-70" : "opacity-0"
              }`}
            />

            <svg
              className={`relative z-10 w-5 h-5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                isDockExpanded ? "rotate-45" : "rotate-0"
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.3}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 5v14M5 12h14"
              />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
