import MonacoEditor, { type OnMount } from "@monaco-editor/react";
import type * as Monaco from "monaco-editor/editor/editor.api";
import { useThemeStore } from "@/app/store/useThemeStore";
import { setupMonaco } from "./monacoSetup";

export type MonacoInstance = Monaco.editor.IStandaloneCodeEditor;

type CodeEditorProps = {
  value: string;
  onChange: (value: string) => void;
  onMount?: (editor: MonacoInstance) => void;
};

const DARK_THEMES = new Set(["dark", "ocean"]);

// VS Code లాంటి HTML editor: Emmet, Tailwind class autocomplete, hover లో CSS
export function CodeEditor({ value, onChange, onMount }: CodeEditorProps) {
  const theme = useThemeStore((state) => state.theme);

  const handleMount: OnMount = (editor) => {
    onMount?.(editor);
  };

  return (
    <MonacoEditor
      language="html"
      value={value}
      theme={DARK_THEMES.has(theme) ? "vs-dark" : "vs"}
      beforeMount={() => setupMonaco()}
      onMount={handleMount}
      onChange={(next) => onChange(next ?? "")}
      loading={<p className="p-4 text-sm text-muted">Loading editor…</p>}
      options={{
        fontSize: 13,
        tabSize: 2,
        wordWrap: "on",
        minimap: { enabled: true },
        automaticLayout: true,
        scrollBeyondLastLine: false,
        formatOnPaste: false,
        quickSuggestions: { other: true, comments: false, strings: true },
        suggest: { showWords: false },
        linkedEditing: true,
        stickyScroll: { enabled: true },
        bracketPairColorization: { enabled: true },
      }}
    />
  );
}
