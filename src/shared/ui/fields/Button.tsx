import type { ButtonHTMLAttributes, Ref } from "react";
import { Loader2, type LucideIcon } from "lucide-react";
import {
  buttonClasses,
  buttonIconSize,
  type ButtonSize,
  type ButtonVariant,
} from "./buttonClasses";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  // Lucide icon component: icon={Plus}. Size, aria-hidden button చూసుకుంటుంది
  icon?: LucideIcon;
  iconPosition?: "start" | "end";
  // Loading లో icon స్థానంలో spinner, button disabled
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

// React 19: ref సాధారణ prop, forwardRef అవసరం లేదు.
// Text లేని icon-only button కి aria-label తప్పనిసరిగా ఇవ్వాలి
export function Button({
  variant = "primary",
  size = "md",
  icon: Icon,
  iconPosition = "start",
  loading = false,
  disabled,
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  const iconClass = `${buttonIconSize[size]} shrink-0`;
  const leading = loading ? (
    <Loader2 className={`${iconClass} animate-spin`} aria-hidden="true" />
  ) : Icon && iconPosition === "start" ? (
    <Icon className={iconClass} aria-hidden="true" />
  ) : null;
  const trailing =
    !loading && Icon && iconPosition === "end" ? (
      <Icon className={`${iconClass} rtl:rotate-180`} aria-hidden="true" />
    ) : null;

  return (
    <button
      // Form లో పెట్టినా పొరపాటున submit కాకూడదు: default "button"
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({
        variant,
        size,
        iconOnly: !children,
        className,
      })}
      {...props}
    >
      {leading}
      {children}
      {trailing}
    </button>
  );
}
