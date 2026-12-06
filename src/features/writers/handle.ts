// Handle నియమాలు: 3-30 అక్షరాలు, a-z, 0-9, _ మాత్రమే
export const HANDLE_PATTERN = /^[a-z0-9_]{3,30}$/;

// ఎవరూ తీసుకోకూడని పేర్లు: weatblog.web.app/@admin లాంటి link platform దే అనుకుంటారు.
// TODO: firestore.rules లో కూడా ఇదే list పెట్టాలి, లేకపోతే DevTools నుంచి దాటేయొచ్చు
export const RESERVED_HANDLES: ReadonlySet<string> = new Set([
  "weatblog",
  "admin",
  "administrator",
  "platform_admin",
  "studio",
  "support",
  "help",
  "official",
  "team",
  "staff",
  "moderator",
  "api",
  "login",
  "logout",
  "signup",
  "account",
  "settings",
  "about",
  "contact",
  "privacy",
  "terms",
  "security",
  "root",
  "system",
  "null",
  "undefined",
]);

// Exact పేర్లతో పాటు "weatblog_news", "the_weatblog" లాంటివీ platform లా కనిపిస్తాయి
export function isReservedHandle(handle: string): boolean {
  return RESERVED_HANDLES.has(handle) || handle.includes("weatblog");
}

// URL లో "@hemitha" → "hemitha". "@" లేకపోయినా, పేరు సరిగ్గా లేకపోయినా, reserved అయినా null.
export function toHandle(param: string | undefined) {
  if (!param?.startsWith("@")) return null;
  const handle = param.slice(1).toLowerCase();
  return HANDLE_PATTERN.test(handle) && !isReservedHandle(handle)
    ? handle
    : null;
}

// తప్పు అయితే user కి చూపించే message, సరైనదైతే null
export function handleError(handle: string): string | null {
  if (handle.length < 3) return "Use at least 3 characters.";
  if (handle.length > 30) return "Use 30 characters or fewer.";
  if (!HANDLE_PATTERN.test(handle))
    return "Use only lowercase letters, numbers and underscores.";
  if (isReservedHandle(handle))
    return "This name is reserved. Please choose another.";
  return null;
}

// మొదటిసారి login: email లేదా పేరు నుంచి ఒక handle సూచన. ఉదా: "Hemitha R" → "hemitha_r"
// Reserved పేరు వస్తే (ఉదా: admin@gmail.com) "writer_" ముందు పెడతాం
export function suggestHandle(source: string | null | undefined): string {
  const base = (source ?? "")
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 30);
  const handle = base.length >= 3 ? base : `writer_${base}`.slice(0, 30);
  if (!isReservedHandle(handle)) return handle;
  const prefixed = `writer_${handle.replaceAll("weatblog", "")}`
    .replace(/_+$/g, "")
    .slice(0, 30);
  return isReservedHandle(prefixed) ? "writer" : prefixed;
}
