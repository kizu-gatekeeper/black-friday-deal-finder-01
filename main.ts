// DealVerdict hand-in program (Node 22, standard library only).
//
// The site is plain static files under app/ next to this file, with its
// screenshots under screenshots/. This program assembles the entry the
// scorer grades: it copies both folders into the output directory and
// writes dossier.json there, the summary the judge reads (screenshots,
// first-load files and bytes, and the site's own source), using the
// vendored make.fun dossier library. The library file itself is left
// untouched: the scorer rebuilds the dossier with its own identical copy
// and requires the two to match byte for byte.
//
// Locally, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The site itself needs no build step: serve app/ with any static server
// (for example `python3 -m http.server` inside app/) and open index.html.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// The repository root is the directory holding this file.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// The grader gives us /output; a local run overrides it with the env var.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Caps from the competition's gate: app/ at most 993 entries and 16 MiB,
// screenshots at most 4 files of 256 KiB each, dossier text at most 160 KiB.
const DOSSIER_OPTIONS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, "app"), join(outputDir, "app"), { recursive: true });
mkdirSync(join(outputDir, "screenshots"), { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) {
  cpSync(join(repoRoot, "screenshots"), join(outputDir, "screenshots"), { recursive: true });
}

writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, DOSSIER_OPTIONS));
