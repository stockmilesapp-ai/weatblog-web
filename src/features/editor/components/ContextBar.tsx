import type { ReactNode } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import {
  BetweenHorizontalEnd,
  BetweenVerticalEnd,
  Columns3,
  PanelTop,
  Rows3,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { CALLOUT_TYPES, type CalloutType } from "../extensions/Callout";

const calloutLabels: Record<CalloutType, string> = {
  info: "Info",
  success: "Tip",
  warning: "Warning",
  danger: "Danger",
};

const calloutDots: Record<CalloutType, string> = {
  info: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

// Cursor table లో / callout లో ఉన్నప్పుడు మాత్రమే: ఆ block కి సంబంధించిన buttons
export function ContextBar({ editor }: { editor: Editor | null }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      table: editor?.isActive("table") ?? false,
      callout: editor?.isActive("callout") ?? false,
      calloutType: (editor?.getAttributes("callout").type ?? "info") as CalloutType,
      youtube: editor?.isActive("youtube") ?? false,
    }),
  });

  if (!editor || !state) return null;
  if (!state.table && !state.callout && !state.youtube) return null;
  const run = () => editor.chain().focus();

  return (
    <div
      role="toolbar"
      aria-label="Block options"
      className="flex flex-wrap items-center gap-1 border-t border-line py-1.5 text-xs"
    >
      {state.table && (
        <>
          <span className="me-1 font-semibold text-muted">Table</span>
          <Small icon={BetweenHorizontalEnd} onClick={() => run().addRowAfter().run()}>Row</Small>
          <Small icon={BetweenVerticalEnd} onClick={() => run().addColumnAfter().run()}>Column</Small>
          <Small icon={Rows3} onClick={() => run().deleteRow().run()}>− Row</Small>
          <Small icon={Columns3} onClick={() => run().deleteColumn().run()}>− Column</Small>
          <Small icon={PanelTop} onClick={() => run().toggleHeaderRow().run()}>Header</Small>
          <Small icon={Trash2} danger onClick={() => run().deleteTable().run()}>Delete table</Small>
        </>
      )}

      {state.callout && (
        <>
          {state.table && <span className="mx-1 h-4 w-px bg-line" aria-hidden="true" />}
          <span className="me-1 font-semibold text-muted">Callout</span>
          {CALLOUT_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={state.calloutType === type}
              onClick={() => run().updateAttributes("callout", { type }).run()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-muted hover:bg-surface hover:text-ink aria-pressed:bg-brand/10 aria-pressed:text-brand"
            >
              <span className={`size-2 rounded-full ${calloutDots[type]}`} aria-hidden="true" />
              {calloutLabels[type]}
            </button>
          ))}
          <Small icon={X} onClick={() => run().lift("callout").run()}>Remove box</Small>
        </>
      )}

      {state.youtube && (
        <>
          <span className="me-1 font-semibold text-muted">Video</span>
          <Small icon={Trash2} danger onClick={() => run().deleteSelection().run()}>Remove video</Small>
        </>
      )}
    </div>
  );
}

function Small({
  icon: Icon,
  danger = false,
  onClick,
  children,
}: {
  icon: LucideIcon;
  danger?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 hover:bg-surface ${
        danger ? "text-danger" : "text-muted hover:text-ink"
      }`}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {children}
    </button>
  );
}
