import type { ReactNode } from "react";
import {
  CircleAlert,
  CircleCheck,
  Info,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react";

export type AlertKind = "info" | "success" | "warning" | "error";

// index.css లోని status రంగులు: --color-info / success / warning / danger
const kinds: Record<
  AlertKind,
  { icon: LucideIcon; box: string; iconColor: string; srLabel: string }
> = {
  info: {
    icon: Info,
    box: "border-info/30 bg-info/10",
    iconColor: "text-info",
    srLabel: "Info",
  },
  success: {
    icon: CircleCheck,
    box: "border-success/30 bg-success/10",
    iconColor: "text-success",
    srLabel: "Success",
  },
  warning: {
    icon: TriangleAlert,
    box: "border-warning/30 bg-warning/10",
    iconColor: "text-warning",
    srLabel: "Warning",
  },
  error: {
    icon: CircleAlert,
    box: "border-danger/30 bg-danger/10",
    iconColor: "text-danger",
    srLabel: "Error",
  },
};

export type AlertMsgProps = {
  kind?: AlertKind;
  // Bold గా పైన. లేకపోతే children మాత్రమే
  title?: ReactNode;
  children?: ReactNode;
  // Kind కి default icon ఉంది. వేరే icon కావాలంటే icon={PartyPopper}, వద్దంటే icon={false}
  icon?: LucideIcon | false;
  // ఇస్తే కుడివైపు X button
  onDismiss?: () => void;
  className?: string;
};

export function AlertMsg({
  kind = "info",
  title,
  children,
  icon,
  onDismiss,
  className = "",
}: AlertMsgProps) {
  const style = kinds[kind];
  const Icon = icon === false ? null : (icon ?? style.icon);
  // error / warning: screen reader వెంటనే చదవాలి (alert). info / success: మెల్లగా (status)
  const role = kind === "error" || kind === "warning" ? "alert" : "status";

  return (
    <div
      role={role}
      className={`rounded-lg border p-4 text-ink ${style.box} ${className}`.trim()}
    >
      <div className="flex items-start gap-3">
        {Icon && (
          <Icon
            className={`mt-0.5 size-5 shrink-0 ${style.iconColor}`}
            aria-hidden="true"
          />
        )}

        <div className="min-w-0 flex-1 text-sm leading-relaxed">
          {/* రంగు, icon చూడలేని వాళ్ళకి kind పేరు చదవాలి */}
          <span className="sr-only">{style.srLabel}: </span>
          {title && (
            <strong className="block leading-tight font-semibold">
              {title}
            </strong>
          )}
          {children && <div className={title ? "mt-1" : ""}>{children}</div>}
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss"
            className="-m-1 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded text-muted transition-colors hover:bg-ink/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
