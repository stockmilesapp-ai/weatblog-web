import { useEffect, useId, useState } from "react";
import { FolderOpen } from "lucide-react";
import { listCategories } from "./posts";
import { toCategory } from "./postFields";

type CategoryInputProps = {
  category: string | null;
  onChange: (category: string | null) => void;
};

// Post category: ఒక్కటే. ఇప్పటికే ఉన్నవి suggestions గా (datalist), లేకపోతే కొత్తది type చేయొచ్చు.
// "Farming " → "farming": tag లాగే ఒకే రూపం, కాబట్టి dropdown లో duplicates రావు.
export function CategoryInput({ category, onChange }: CategoryInputProps) {
  const listId = useId();
  const [known, setKnown] = useState<string[]>([]);
  const [text, setText] = useState(category ?? "");

  // బయటి నుంచి category మారితే (Code post <meta name="category">) box కూడా
  const [prev, setPrev] = useState(category);
  if (prev !== category) {
    setPrev(category);
    setText(category ?? "");
  }

  useEffect(() => {
    listCategories().then(setKnown, () => setKnown([]));
  }, []);

  function commit(raw: string) {
    const next = toCategory(raw);
    setText(next ?? "");
    if (next !== category) onChange(next);
  }

  return (
    <label className="flex items-center gap-1.5 text-sm">
      <FolderOpen className="size-4 text-muted" aria-hidden="true" />
      <span className="sr-only">Category</span>
      <input
        list={listId}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          // List లోంచి ఎంచుకుంటే వెంటనే
          if (known.includes(e.target.value)) commit(e.target.value);
        }}
        onBlur={() => commit(text)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit(text);
          }
        }}
        placeholder="Category, e.g. farming"
        className="w-56 rounded-full border border-line bg-transparent px-3 py-0.5 text-ink placeholder:text-muted/60 focus:border-brand focus:outline-none"
      />
      <datalist id={listId}>
        {known.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </label>
  );
}
