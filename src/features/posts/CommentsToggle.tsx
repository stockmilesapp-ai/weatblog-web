import { MessageCircle, MessageCircleOff } from "lucide-react";

// Studio: ఈ post లో comments open / closed. Close అయితే కొత్తవి రావు, ఉన్నవి కనిపిస్తాయి
export function CommentsToggle({ closed, onChange }: { closed: boolean; onChange: (closed: boolean) => void }) {
  const Icon = closed ? MessageCircleOff : MessageCircle;
  return (
    <button
      type="button"
      onClick={() => onChange(!closed)}
      aria-pressed={!closed}
      title={closed ? "Readers can't add comments. Click to open." : "Readers can comment. Click to close."}
      className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 py-0.5 text-sm text-muted hover:border-brand hover:text-ink"
    >
      <Icon className="size-4" aria-hidden="true" />
      Comments: {closed ? "Closed" : "Open"}
    </button>
  );
}
