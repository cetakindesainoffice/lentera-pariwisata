// Patch lokal untuk Windows tanpa Developer Mode / hak Administrator.
//
// Next.js 16 (Turbopack) membuat junction di `.next/standalone/.next/node_modules/*`.
// Saat menyalin standalone output, `@opennextjs/aws` mencoba membuat symlink baru
// dan gagal dengan EPERM di Windows. Patch ini mengganti fallback-nya menjadi
// salinan rekursif (dereference) sehingga build OpenNext tetap berjalan.
//
// Jalankan: `npm run patch:opennext` (ulangi setelah `npm install`).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const target = path.resolve("node_modules/@opennextjs/aws/dist/build/copyTracedFiles.js");

if (!existsSync(target)) {
  console.log("Lewati patch: @opennextjs/aws tidak ditemukan.");
  process.exit(0);
}

let source = readFileSync(target, "utf8");

const replacement = `        if (symlink) {
            try {
                symlinkSync(symlink, to);
            }
            catch (e) {
                if (e.code !== "EEXIST") {
                    // Windows tanpa hak symlink: salin target secara rekursif.
                    cpSync(symlink, to, { recursive: true });
                }
            }
        }`;

const needle = `        if (symlink) {
            try {
                symlinkSync(symlink, to);
            }
            catch (e) {
                if (e.code !== "EEXIST") {
                    throw e;
                }
            }
        }`;

if (source.includes(replacement)) {
  console.log("Patch OpenNext sudah terpasang.");
  process.exit(0);
}

if (!source.includes(needle)) {
  console.error("Pola tidak ditemukan; versi @opennextjs/aws mungkin berbeda.");
  process.exit(1);
}

source = source.replace(needle, replacement);
writeFileSync(target, source, "utf8");
console.log("Patch OpenNext Windows terpasang.");
