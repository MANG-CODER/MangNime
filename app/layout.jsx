import {
  Bricolage_Grotesque,
  Playfair_Display,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import RateLimitPopups from "@/components/layout/RateLimitPopups";
import { NavHistoryTracker } from "@/components/ui/BackButton";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://mangnime.my.id"),
  title: "MangNime — Anime & Komik",
  description:
    "Nonton anime subtitle Indonesia dan baca komik manga, manhwa, manhua gratis dengan antarmuka bersih tanpa iklan mengganggu.",
  icons: {
    icon: "/img/Icon.svg",
    apple: "/img/Icon2.svg",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FDFAFA" },
    { media: "(prefers-color-scheme: dark)", color: "#120E10" },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("mangnime_theme");var d=t==="dark";document.documentElement.classList.toggle("dark",d);document.documentElement.dataset.theme=d?"dark":"light";}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className="scroll-smooth scroll-pt-16 md:scroll-pt-20"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${bricolage.variable} ${playfair.variable} ${jetbrainsMono.variable} font-body bg-canvas text-ink antialiased flex flex-col min-h-[100dvh] selection:bg-accent selection:text-accent-ink`}
      >
        <ThemeProvider>
          <NavHistoryTracker />
          <Navbar />
          <main className="flex-1 w-full min-w-0 overflow-x-clip">
            {children}
          </main>
          <Footer />
          <RateLimitPopups />
        </ThemeProvider>
      </body>
    </html>
  );
}
