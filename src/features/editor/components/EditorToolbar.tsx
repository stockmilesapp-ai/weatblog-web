import type { ReactNode } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Italic,
  Link,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  SquareCode,
  Strikethrough,
  Underline,
  Undo2,
  type LucideIcon,
} from "lucide-react";

import type { PostEditorKit } from "../usePostEditor";
import { InsertMenu } from "./InsertMenu";

type EditorToolbarProps = {
  kit: PostEditorKit;
  onImportTitle?: (title: string) => void;
};

// Mac లో ⌘, మిగతా వాటిలో Ctrl: tooltip లో shortcut చూపించడానికి
const mod =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)
    ? "⌘"
    : "Ctrl+";

export function EditorToolbar({ kit, onImportTitle }: EditorToolbarProps) {
  const editor: Editor | null = kit.editor;
  // Hook ఎప్పుడూ ఒకే క్రమంలో: editor null అయినా ముందే పిలవాలి
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      paragraph: editor?.isActive("paragraph") ?? false,
      h2: editor?.isActive("heading", { level: 2 }) ?? false,
      h3: editor?.isActive("heading", { level: 3 }) ?? false,
      bold: editor?.isActive("bold") ?? false,
      italic: editor?.isActive("italic") ?? false,
      underline: editor?.isActive("underline") ?? false,
      strike: editor?.isActive("strike") ?? false,
      code: editor?.isActive("code") ?? false,
      link: editor?.isActive("link") ?? false,
      bulletList: editor?.isActive("bulletList") ?? false,
      orderedList: editor?.isActive("orderedList") ?? false,
      blockquote: editor?.isActive("blockquote") ?? false,
      codeBlock: editor?.isActive("codeBlock") ?? false,
      canUndo: editor?.can().undo() ?? false,
      canRedo: editor?.can().redo() ?? false,
    }),
  });

  if (!editor || !state) return null;
  const run = () => editor.chain().focus();

  function editLink() {
    if (!editor) return;
    const current = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL", current ?? "https://");
    if (url === null) return; // Cancel
    if (url.trim() === "") {
      run().extendMarkRange("link").unsetLink().run();
      return;
    }
    run().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  return (
    // main scroll అయినా toolbar పైనే ఉండాలి.
    // Formatting buttons మాత్రమే పక్కకి scroll: Insert dropdown దాని బయట, లేకపోతే కత్తిరించబడుతుంది
    <div className="flex items-center py-2">
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto"
      >
        <Tool icon={Undo2} label="Undo" shortcut={`${mod}Z`} disabled={!state.canUndo} onClick={() => run().undo().run()} />
        <Tool icon={Redo2} label="Redo" shortcut={`${mod}⇧Z`} disabled={!state.canRedo} onClick={() => run().redo().run()} />
        <Divider />
        <Tool icon={Pilcrow} label="Paragraph" active={state.paragraph} onClick={() => run().setParagraph().run()} />
        <Tool icon={Heading2} label="Heading" active={state.h2} onClick={() => run().toggleHeading({ level: 2 }).run()} />
        <Tool icon={Heading3} label="Subheading" active={state.h3} onClick={() => run().toggleHeading({ level: 3 }).run()} />
        <Divider />
        <Tool icon={Bold} label="Bold" shortcut={`${mod}B`} active={state.bold} onClick={() => run().toggleBold().run()} />
        <Tool icon={Italic} label="Italic" shortcut={`${mod}I`} active={state.italic} onClick={() => run().toggleItalic().run()} />
        <Tool icon={Underline} label="Underline" shortcut={`${mod}U`} active={state.underline} onClick={() => run().toggleUnderline().run()} />
        <Tool icon={Strikethrough} label="Strikethrough" active={state.strike} onClick={() => run().toggleStrike().run()} />
        <Tool icon={Code} label="Inline code" active={state.code} onClick={() => run().toggleCode().run()} />
        <Tool icon={Link} label="Link" active={state.link} onClick={editLink} />
        <Divider />
        <Tool icon={List} label="Bullet list" active={state.bulletList} onClick={() => run().toggleBulletList().run()} />
        <Tool icon={ListOrdered} label="Numbered list" active={state.orderedList} onClick={() => run().toggleOrderedList().run()} />
        <Tool icon={Quote} label="Quote" active={state.blockquote} onClick={() => run().toggleBlockquote().run()} />
        <Tool icon={SquareCode} label="Code block" active={state.codeBlock} onClick={() => run().toggleCodeBlock().run()} />
        <Tool icon={Minus} label="Divider line" onClick={() => run().setHorizontalRule().run()} />
      </div>
      <Divider />
      <InsertMenu kit={kit} onImportTitle={onImportTitle} />
    </div>
  );
}

function Tool({
  icon: Icon,
  label,
  shortcut,
  active = false,
  disabled = false,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  shortcut?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}): ReactNode {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={shortcut ? `${label} (${shortcut})` : label}
      className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-40 aria-pressed:bg-brand/10 aria-pressed:text-brand"
    >
      <Icon className="size-4.5" aria-hidden="true" />
    </button>
  );
}

function Divider() {
  return <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />;
}
