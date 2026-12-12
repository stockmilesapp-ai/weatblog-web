import {
  EditorContent,
  useEditorState,
  type Editor as TiptapEditor,
} from "@tiptap/react";
import { AlertMsg } from "@/shared/ui/fields/AlertMsg";
import { EditorToolbar } from "./components/EditorToolbar";
import { ContextBar } from "./components/ContextBar";
import type { PostEditorKit } from "./usePostEditor";

type EditorProps = {
  kit: PostEditorKit;
  /** Import లో title వస్తే: post title ఖాళీగా ఉంటే నింపడానికి */
  onImportTitle?: (title: string) => void;
};

export default function Editor({ kit, onImportTitle }: EditorProps) {
  const { editor, notice, setNotice } = kit;

  return (
    <div className="flex flex-col">
      {/* main scroll అయినా toolbar పైనే: table / callout buttons కూడా దానితో పాటే */}
      <div className="sticky -top-4 z-10 -mx-1 border-b border-line bg-page/95 px-1 backdrop-blur md:-top-8">
        <EditorToolbar kit={kit} onImportTitle={onImportTitle} />
        <ContextBar editor={editor} />
      </div>
      {notice && (
        <AlertMsg kind="warning" onDismiss={() => setNotice(null)} className="mt-4">
          {notice}
        </AlertMsg>
      )}
      <EditorContent editor={editor} className="pt-6" />
      <WordCount editor={editor} />
    </div>
  );
}

function WordCount({ editor }: { editor: TiptapEditor | null }) {
  const words = useEditorState({
    editor,
    selector: (ctx) => {
      const text = ctx.editor?.state.doc.textContent.trim() ?? "";
      return text ? text.split(/\s+/).length : 0;
    },
  });

  return (
    <p className="mt-6 border-t border-line pt-3 text-xs text-muted">
      {words} {words === 1 ? "word" : "words"}
    </p>
  );
}
