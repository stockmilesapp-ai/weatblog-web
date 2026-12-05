// Button styles: Button.tsx తో పాటు <Link> లాంటివీ ఇవే classes వాడొచ్చు
export type ButtonVariant = "primary" | "outline" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

// Theme రంగులు (brand, on-brand, ink, page) మాత్రమే: ప్రతి theme లో అదే button సరిపోతుంది
const base =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border font-semibold whitespace-nowrap transition-colors focus-visible:ring-4 focus-visible:ring-brand/30 focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary:
    "border-brand bg-brand text-on-brand shadow-sm enabled:hover:bg-brand/90",
  outline: "border-brand text-brand enabled:hover:bg-brand/10",
  ghost: "border-transparent text-muted enabled:hover:bg-page enabled:hover:text-ink",
};

const sizes: Record<ButtonSize, { text: string; iconOnly: string; icon: string }> = {
  sm: { text: "px-3 py-1.5 text-xs", iconOnly: "size-8", icon: "size-3.5" },
  md: { text: "px-5 py-2.5 text-sm", iconOnly: "size-10", icon: "size-4" },
  lg: { text: "px-6 py-3 text-base", iconOnly: "size-12", icon: "size-5" },
};

export const buttonIconSize: Record<ButtonSize, string> = {
  sm: sizes.sm.icon,
  md: sizes.md.icon,
  lg: sizes.lg.icon,
};

// <Link> / <a> కూడా button లా కనిపించాలంటే: <Link className={buttonClasses()} />
export function buttonClasses({
  variant = "primary",
  size = "md",
  iconOnly = false,
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
  className?: string;
} = {}) {
  const padding = iconOnly ? sizes[size].iconOnly : sizes[size].text;
  return `${base} ${variants[variant]} ${padding} ${className}`.trim();
}
