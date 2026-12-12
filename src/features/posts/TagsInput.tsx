import { useState, type KeyboardEvent } from "react";
import { Hash, X } from "lucide-react";
import { MAX_TAGS, normalizeTags } from "./postFields";

type TagsInputProps = {
  tags: string[];
  onChange: (tags: string[]) => void;
};

// Post topics: Enter లేదా comma తో chip, × తో తీసేయడం, Backspace తో చివరిది. గరిష్టంగా 5
export function TagsInput({ tags, onChange }: TagsInputProps) {
  const [text, setText] = useState("");
  const full = tags.length >= MAX_TAGS;

  function add(raw: string) {
    const next = normalizeTags([...tags, ...raw.split(",")]);
    if (next.join() !== tags.join()) onChange(next);
    setText("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if ((e.key === "Enter" || e.key === ",") && text.trim()) {
      e.preventDefault();
      add(text);
    } else if (e.key === "Backspace" && !text && tags.length) {
      onChange(tags.slice(0, -1));
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-sm">
      <Hash className="size-4 text-muted" aria-hidden="true" />
      {tags.map((tag) => (
        <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-brand/10 py-0.5 ps-2.5 pe-1 text-brand">
          {tag}
          <button
            type="button"
            onClick={() => onChange(tags.filter((t) => t !== tag))}
            aria-label={`Remove tag ${tag}`}
            className="cursor-pointer rounded-full p-0.5 hover:bg-brand/20"
          >
            <X className="size-3" aria-hidden="true" />
          </button>
        </span>
      ))}
      {!full && (
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => text.trim() && add(text)}
          placeholder={tags.length ? "Add topic" : `Add topics (up to ${MAX_TAGS}), e.g. finance`}
          aria-label="Post topics"
          className="min-w-32 flex-1 bg-transparent py-0.5 text-ink placeholder:text-muted/60 focus:outline-none"
        />
      )}
    </div>
  );
}
