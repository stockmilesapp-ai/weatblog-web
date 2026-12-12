// ఒక్కసారి run చేయాలి: public/og-image.png (1200x630) WhatsApp / social preview image
// node scripts/make-og-image.mjs
import sharp from "sharp";

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff7ed"/><stop offset="1" stop-color="#fed7aa"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="0" y="0" width="1200" height="14" fill="#c2410c"/>
  <circle cx="1040" cy="120" r="220" fill="#fdba74" opacity="0.35"/>
  <circle cx="1120" cy="560" r="160" fill="#fb923c" opacity="0.25"/>
  <text x="90" y="290" font-family="Georgia, 'Times New Roman', serif" font-style="italic"
        font-weight="700" font-size="128" fill="#c2410c">WeAtBlog</text>
  <text x="94" y="380" font-family="Helvetica, Arial, sans-serif" font-size="44" fill="#431407">
    Write what's on your mind.</text>
  <text x="94" y="440" font-family="Helvetica, Arial, sans-serif" font-size="44" fill="#7c2d12">
    Find writers and read their stories.</text>
  <text x="94" y="560" font-family="Helvetica, Arial, sans-serif" font-size="30" fill="#9a3412">
    weatblog.web.app</text>
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile("public/og-image.png");
console.log("public/og-image.png written");
