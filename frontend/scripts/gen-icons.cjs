/**
 * Generate PWA icons dari SVG menggunakan sharp.
 * Run: node scripts/gen-icons.cjs
 */
const sharp = require("../node_modules/sharp");
const path  = require("path");
const fs    = require("fs");

const SVG_SRC = path.join(__dirname, "../public/icons/icon.svg");
const OUT_DIR = path.join(__dirname, "../public/icons");

const svgBuffer = fs.readFileSync(SVG_SRC);

const ICONS = [
  { name: "icon-192.png",       size: 192 },
  { name: "icon-512.png",       size: 512 },
  { name: "apple-touch-icon.png", size: 180 },
  { name: "favicon.png",         size: 48  },
];

(async () => {
  for (const icon of ICONS) {
    const outPath = path.join(OUT_DIR, icon.name);
    await sharp(svgBuffer, { density: Math.round((icon.size / 512) * 300) })
      .resize(icon.size, icon.size, { fit: "contain", background: { r: 29, g: 78, b: 216, alpha: 1 } })
      .png()
      .toFile(outPath);
    console.log(`✓ ${icon.name} (${icon.size}×${icon.size})`);
  }
  console.log("Done!");
})().catch(console.error);
