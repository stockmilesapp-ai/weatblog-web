// URL లో "@hemitha" → "hemitha". "@" లేకపోయినా, పేరు సరిగ్గా లేకపోయినా null.
export function toHandle(param: string | undefined) {
  if (!param?.startsWith("@")) return null;
  const handle = param.slice(1).toLowerCase();
  return /^[a-z0-9_]{3,30}$/.test(handle) ? handle : null;
}
