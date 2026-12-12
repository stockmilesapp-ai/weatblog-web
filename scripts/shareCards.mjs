// WhatsApp / social preview కోసం 1200x630 cards (writer, post). prerender-share.mjs వాడుతుంది.
// చతురస్ర photo అయితే WhatsApp చిన్న thumbnail మాత్రమే చూపిస్తుంది; 1200x630 అయితే పెద్ద card.

import sharp from "sharp";

export const CARD_W = 1200;
export const CARD_H = 630;

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "Helvetica, Arial, sans-serif";

const xml = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Font కొలవలేం, అందుకే అక్షరాల లెక్కతో పదాల మధ్య line break.
 * maxLines దాటితే చివర "…".
 */
function wrap(text, perLine, maxLines) {
  const words = String(text).replace(/\s+/g, " ").trim().split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= perLine || !line) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].slice(0, perLine - 1).trimEnd()}…`;
    return kept;
  }
  return lines.map((l) => (l.length > perLine + 4 ? `${l.slice(0, perLine)}…` : l));
}

const tspans = (lines, x, lineHeight) =>
  lines.map((l, i) => `<tspan x="${x}" dy="${i ? lineHeight : 0}">${xml(l)}</tspan>`).join("");

const background = `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff7ed"/><stop offset="1" stop-color="#fed7aa"/>
    </linearGradient>
  </defs>
  <rect width="${CARD_W}" height="${CARD_H}" fill="url(#bg)"/>
  <rect width="${CARD_W}" height="14" fill="#c2410c"/>
  <circle cx="1090" cy="90" r="200" fill="#fdba74" opacity="0.3"/>
  <circle cx="1150" cy="600" r="140" fill="#fb923c" opacity="0.2"/>`;

const brand = (y) => `
  <text x="1110" y="${y}" text-anchor="end" font-family="${SERIF}" font-style="italic"
        font-weight="700" font-size="44" fill="#c2410c">WeAtBlog</text>`;

/** Google photo → వృత్తాకార PNG. రాకపోతే పేరు మొదటి అక్షరం */
async function avatar(photoURL, name, size) {
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></svg>`,
  );
  if (photoURL) {
    try {
      const res = await fetch(photoURL);
      if (res.ok) {
        const img = Buffer.from(await res.arrayBuffer());
        return await sharp(img)
          .resize(size, size, { fit: "cover" })
          .composite([{ input: mask, blend: "dest-in" }])
          .png()
          .toBuffer();
      }
    } catch {
      // పడిపోతే initials
    }
  }
  const letter = xml((name.replace(/^@/, "")[0] ?? "W").toUpperCase());
  return sharp(
    Buffer.from(`<svg width="${size}" height="${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#c2410c"/>
      <text x="50%" y="50%" dy="0.35em" text-anchor="middle" font-family="${SANS}"
            font-weight="700" font-size="${size * 0.45}" fill="#fff">${letter}</text>
    </svg>`),
  )
    .png()
    .toBuffer();
}

/** ఫోటో చుట్టూ తెల్ల ring */
const ring = (cx, cy, r) =>
  `<circle cx="${cx}" cy="${cy}" r="${r + 8}" fill="#fff"/><circle cx="${cx}" cy="${cy}" r="${r + 8}" fill="none" stroke="#fdba74" stroke-width="3"/>`;

async function render(svg, layers) {
  return sharp(Buffer.from(svg)).composite(layers).png({ compressionLevel: 9 }).toBuffer();
}

/** /@handle card: పెద్ద photo, పేరు, @handle, stories count */
export async function writerCard({ name, handle, photoURL, count }) {
  const size = 280;
  const left = 90;
  const top = 150;
  const x = left + size + 70;
  const nameLines = wrap(name, 18, 2);
  const nameY = nameLines.length > 1 ? 215 : 250;
  const after = nameY + (nameLines.length - 1) * 74;
  const stories = count ? `${count} ${count === 1 ? "story" : "stories"} on WeAtBlog` : "Writer on WeAtBlog";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}">
  ${background}
  ${ring(left + size / 2, top + size / 2, size / 2)}
  <text x="${x}" y="${nameY}" font-family="${SERIF}" font-weight="700" font-size="66" fill="#431407">${tspans(nameLines, x, 74)}</text>
  <text x="${x}" y="${after + 64}" font-family="${SANS}" font-weight="700" font-size="38" fill="#c2410c">@${xml(handle)}</text>
  <text x="${x}" y="${after + 124}" font-family="${SANS}" font-size="34" fill="#7c2d12">${xml(stories)}</text>
  <text x="90" y="565" font-family="${SANS}" font-size="28" fill="#9a3412">weatblog.web.app/@${xml(handle)}</text>
  ${brand(568)}
</svg>`;

  return render(svg, [{ input: await avatar(photoURL, name, size), left, top }]);
}

/** Post card: పెద్ద title, కింద writer photo + పేరు + read time */
export async function postCard({ title, name, handle, photoURL, readingMinutes }) {
  const size = 96;
  const left = 90;
  const top = 462;
  const lines = wrap(title, 27, 3);
  const titleY = lines.length === 3 ? 150 : lines.length === 2 ? 190 : 240;
  const meta = [readingMinutes ? `${readingMinutes} min read` : null, `@${handle}`]
    .filter(Boolean)
    .join(" · ");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}">
  ${background}
  <text x="90" y="${titleY}" font-family="${SERIF}" font-weight="700" font-size="64" fill="#431407">${tspans(lines, 90, 82)}</text>
  ${ring(left + size / 2, top + size / 2, size / 2)}
  <text x="${left + size + 34}" y="${top + 42}" font-family="${SANS}" font-weight="700" font-size="34" fill="#431407">${xml(wrap(name, 26, 1)[0])}</text>
  <text x="${left + size + 34}" y="${top + 86}" font-family="${SANS}" font-size="28" fill="#9a3412">${xml(meta)}</text>
  ${brand(568)}
</svg>`;

  return render(svg, [{ input: await avatar(photoURL, name, size), left, top }]);
}
