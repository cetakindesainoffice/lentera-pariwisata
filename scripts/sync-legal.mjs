import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const root = resolve(process.cwd());
const source = resolve(root, "syarat_dan_ketentuan_po_bus_lentera_pariwisata.md");
const target = resolve(root, "src/content/terms.ts");

const content = readFileSync(source, "utf8");

mkdirSync(dirname(target), { recursive: true });
writeFileSync(
  target,
  `// Berkas ini dibuat otomatis oleh scripts/sync-legal.mjs. Jangan edit manual.\n// Sumber: syarat_dan_ketentuan_po_bus_lentera_pariwisata.md\n\nexport const TERMS_MARKDOWN = ${JSON.stringify(content)};\n`,
  "utf8",
);

console.log(`S&K disalin ke ${target} (${content.length} karakter).`);
