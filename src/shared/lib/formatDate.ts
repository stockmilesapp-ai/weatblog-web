/** "11 Dec 2026" (reader భాషలో) */
export const formatDate = (date: Date | null) =>
  date?.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) ?? "";
