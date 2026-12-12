import { Loader2 } from "lucide-react";

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex justify-center py-16" role="status">
      <Loader2 className="size-6 animate-spin text-muted" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
