import Link from "next/link";

export default function Button({
  children,
  href,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) {
  const baseStyles =
    "inline-flex items-center justify-center font-bold transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:pointer-events-none";

  const sizes = {
    sm: "px-4 py-2 text-xs rounded-full",
    md: "px-6 py-2.5 text-xs md:text-sm rounded-full",
    lg: "px-8 py-3.5 text-sm md:text-base rounded-full",
  };

  const variants = {
    primary: "bg-accent hover:opacity-90 text-accent-ink shadow-vogue-blush",
    secondary: "bg-surface hover:bg-tint text-ink border border-strong/70",
    tertiary:
      "bg-canvas hover:bg-surface text-muted hover:text-ink border border-subtle",
    gold: "bg-ink hover:opacity-90 text-canvas shadow-gfx-sm",
  };

  const combinedClasses = `${baseStyles} ${sizes[size]} ${variants[variant]} ${className}`;

  if (href) {
    return (
      <Link href={href} className={combinedClasses} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button className={combinedClasses} {...props}>
      {children}
    </button>
  );
}
