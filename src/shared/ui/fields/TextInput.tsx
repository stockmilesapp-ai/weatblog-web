import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import type { LucideIcon } from "lucide-react";

// Text లాంటి types మాత్రమే. checkbox, file లాంటివి వేరే components
type TextLikeType = "text" | "email" | "search" | "url" | "tel" | "password";

export type TextInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "prefix"
> & {
  type?: TextLikeType;
  label?: ReactNode;
  // Input కింద సహాయ సందేశం. error ఉంటే దాని స్థానంలో error చూపిస్తాం
  hint?: ReactNode;
  error?: ReactNode;
  // Lucide icon: icon={Mail}. Decoration మాత్రమే, screen reader చదవదు
  icon?: LucideIcon;
  iconPosition?: "start" | "end";
  // Box లోపల text: prefix="weatblog.web.app/@" , suffix="words"
  prefix?: ReactNode;
  suffix?: ReactNode;
  // బయటి div కి. Input కి కావాలంటే inputClassName
  className?: string;
  inputClassName?: string;
  ref?: Ref<HTMLInputElement>;
};

// React 19: ref సాధారణ prop. <input> కి వెళ్ళే ప్రతి prop (value, onChange, name, required...) అలాగే పనిచేస్తుంది
export function TextInput({
  type = "text",
  id,
  label,
  hint,
  error,
  icon: Icon,
  iconPosition = "start",
  prefix,
  suffix,
  className = "",
  inputClassName = "",
  required,
  disabled,
  ...props
}: TextInputProps) {
  // id ఇవ్వకపోతే label → input కలపడానికి మనమే ఒకటి తయారుచేస్తాం
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;
  const invalid = Boolean(error);

  const icon = Icon ? (
    <Icon
      className={`size-4 shrink-0 text-muted ${iconPosition === "start" ? "me-2" : "ms-2"}`}
      aria-hidden="true"
    />
  ) : null;

  return (
    <div className={`flex flex-col gap-1 ${className}`.trim()}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-ink">
          {label}
          {required && (
            <span className="ms-0.5 text-brand" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      {/* prefix / suffix input కి అతుక్కుని ఉంటాయి: "weatblog.web.app/@hemitha" ఒకే URL లా చదవాలి.
          Icons కి మాత్రమే ఖాళీ (me-2 / ms-2) */}
      {/* Border, focus ring box కి: లోపల icon / prefix / suffix ఉన్నా ఒకే field లా కనిపిస్తుంది */}
      <div
        className={`flex items-center rounded-lg border bg-surface px-3 shadow-sm transition-colors focus-within:ring-4 ${
          invalid
            ? "border-red-500 focus-within:ring-red-500/25"
            : "border-line focus-within:border-brand focus-within:ring-brand/25"
        } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
      >
        {iconPosition === "start" && icon}
        {prefix && (
          <span className="shrink-0 text-sm whitespace-nowrap text-muted">
            {prefix}
          </span>
        )}

        <input
          id={inputId}
          type={type}
          required={required}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={message ? messageId : undefined}
          className={`h-10 w-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/70 disabled:cursor-not-allowed ${inputClassName}`.trim()}
          {...props}
        />

        {suffix && (
          <span className="shrink-0 text-sm whitespace-nowrap text-muted">
            {suffix}
          </span>
        )}
        {iconPosition === "end" && icon}
      </div>

      {message && (
        <p
          id={messageId}
          // error వస్తే screen reader వెంటనే చదవాలి
          role={invalid ? "alert" : undefined}
          className={`text-xs ${invalid ? "text-red-600" : "text-muted"}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
