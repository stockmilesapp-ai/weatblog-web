import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Check, Copy, Pencil } from "lucide-react";
import { Button } from "@/shared/ui/fields/Button";
import { TextInput } from "@/shared/ui/fields/TextInput";
import { handleError } from "./handle";

type ShareLinkProps = {
  handle: string;
  /** false: ఇంకా Firestore లో లేదు (సూచన మాత్రమే). మొదటి నుంచే edit form, "Claim link" */
  saved?: boolean;
  // Save నొక్కితే. Promise ఇస్తే save అయ్యేవరకు button loading లో ఉంటుంది
  onSave: (handle: string) => void | Promise<void>;
};

// Writer page link: చూపించడం, copy చేయడం, @ తర్వాత భాగం అక్కడికక్కడే మార్చడం
export function ShareLink({ handle, saved = true, onSave }: ShareLinkProps) {
  const [editing, setEditing] = useState(!saved);
  const [draft, setDraft] = useState(handle);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const editButtonRef = useRef<HTMLButtonElement>(null);

  // Local dev లో localhost, live site లో weatblog.web.app: link ఎక్కడైనా పనిచేస్తుంది
  const origin = window.location.origin;
  const host = window.location.host;
  const url = `${origin}/@${handle}`;

  function startEditing() {
    setDraft(handle);
    setError(null);
    setEditing(true);
  }

  function stopEditing() {
    setEditing(false);
    // Keyboard user focus కోల్పోకుండా pencil button కి తిరిగి
    requestAnimationFrame(() => editButtonRef.current?.focus());
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const next = draft.trim();
    const problem = handleError(next);
    if (problem) {
      setError(problem);
      return;
    }
    if (next === handle && saved) {
      stopEditing();
      return;
    }
    setSaving(true);
    try {
      await onSave(next);
      stopEditing();
    } catch (e) {
      console.error("save handle failed", e);
      setError(
        e instanceof Error && e.name === "HandleTakenError"
          ? e.message
          : "Couldn't save your link. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard అనుమతి లేకపోతే: user link ని select చేసి copy చేసుకోవచ్చు
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") stopEditing();
  }

  if (editing) {
    return (
      <form onSubmit={save} className="flex flex-wrap items-start gap-2">
        <TextInput
          aria-label="Your page link"
          prefix={`${host}/@`}
          value={draft}
          // Handle ఎప్పుడూ lowercase: type చేస్తున్నప్పుడే మార్చేస్తాం
          onChange={(event) => {
            setDraft(event.target.value.toLowerCase());
            setError(null);
          }}
          onKeyDown={onKeyDown}
          error={error}
          hint="3–30 characters: lowercase letters, numbers and underscores."
          maxLength={30}
          autoComplete="off"
          spellCheck={false}
          autoFocus
          className="min-w-64 flex-1"
        />
        <div className="flex gap-2">
          <Button type="submit" size="sm" icon={Check} loading={saving} className="h-10">
            {saved ? "Save" : "Claim link"}
          </Button>
          {saved && (
            <Button variant="ghost" size="sm" onClick={stopEditing} disabled={saving} className="h-10">
              Cancel
            </Button>
          )}
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="min-w-0 rounded font-medium break-all text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand"
      >
        {host}/@{handle}
      </a>
      <Button
        ref={editButtonRef}
        variant="ghost"
        size="sm"
        icon={Pencil}
        onClick={startEditing}
        aria-label="Edit your page link"
        title="Edit link"
      />
      <Button
        variant="ghost"
        size="sm"
        icon={copied ? Check : Copy}
        onClick={copy}
        aria-label={copied ? "Link copied" : "Copy link"}
        title={copied ? "Copied" : "Copy link"}
      />
    </div>
  );
}
