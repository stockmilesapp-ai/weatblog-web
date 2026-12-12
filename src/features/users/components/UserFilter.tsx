import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { TextInput } from "@/shared/ui/fields/TextInput";
import { type Account } from "@/features/auth/auth";

type FilterableField = "displayName" | "status" | "role" | "handle";

const FIELD_LABELS: Record<FilterableField, string> = {
  displayName: "name",
  status: "status",
  role: "role",
  handle: "handle",
};

const FIELDS: FilterableField[] = ["displayName", "status", "role", "handle"];

type Suggestion = {
  field: FilterableField;
  value: string;
};

type UserFilterProps = {
  users: Account[];
  onFilterChange: (filtered: Account[]) => void;
};

// Users list పైన search: name, status, role, handle లో ఏదైనా match అయితే సూచిస్తుంది.
// Suggestion ఎంచుకున్నాక అదే attribute/value తో users list filter అవుతుంది.
export function UserFilter({ users, onFilterChange }: UserFilterProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Suggestion | null>(null);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo<Suggestion[]>(() => {
    const term = query.trim().toLowerCase();
    if (!term || selected) return [];

    const seen = new Set<string>();
    const matches: Suggestion[] = [];

    for (const user of users) {
      for (const field of FIELDS) {
        const value = user[field];
        if (!value) continue;
        if (!value.toLowerCase().includes(term)) continue;

        const key = `${field}:${value}`;
        if (seen.has(key)) continue;
        seen.add(key);
        matches.push({ field, value });
      }
    }

    return matches.slice(0, 8);
  }, [query, users, selected]);

  useEffect(() => {
    if (!selected) {
      onFilterChange(users);
      return;
    }

    onFilterChange(
      users.filter((user) => user[selected.field] === selected.value),
    );
  }, [selected, users, onFilterChange]);

  // Filter input బయట click చేస్తే suggestions dropdown మూసుకోవాలి
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSelect(suggestion: Suggestion) {
    setSelected(suggestion);
    setQuery(suggestion.value);
    setOpen(false);
  }

  function handleClear() {
    setSelected(null);
    setQuery("");
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-xs">
      <TextInput
        type="search"
        icon={Search}
        placeholder="Filter by name, status, role, handle"
        value={query}
        onChange={(event) => {
          setSelected(null);
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        suffix={
          query ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear filter"
              className="flex items-center text-muted hover:text-ink"
            >
              <X className="size-4" />
            </button>
          ) : undefined
        }
      />

      {open && suggestions.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-line bg-surface shadow-lg">
          {suggestions.map((suggestion) => (
            <li key={`${suggestion.field}:${suggestion.value}`}>
              <button
                type="button"
                onClick={() => handleSelect(suggestion)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-ink hover:bg-brand/10"
              >
                <span className="truncate capitalize">
                  {suggestion.value}
                </span>
                <span className="shrink-0 text-xs text-muted">
                  {FIELD_LABELS[suggestion.field]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
