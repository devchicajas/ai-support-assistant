#!/usr/bin/env node
/**
 * Batch-post Chica eval questions to a running app (default http://localhost:3000).
 *
 * Usage:
 *   1. npm run dev   (in another terminal, with .env.local set)
 *   2. npm run eval:chica
 *
 * Optional: EVAL_BASE_URL=https://your-deploy.vercel.app npm run eval:chica
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const path = join(root, "evals", "product-assistant-eval-set.json");
const base = (process.env.EVAL_BASE_URL || "http://localhost:3000").replace(/\/$/, "");

const rows = JSON.parse(readFileSync(path, "utf8"));
const delayMs = Number(process.env.EVAL_DELAY_MS) || 600;

async function main() {
  console.log(`Posting ${rows.length} questions to ${base}/api/ask …\n`);

  let ok = 0;
  let fail = 0;
  const results = [];

  for (const row of rows) {
    try {
      const res = await fetch(`${base}/api/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: row.question }),
      });
      const text = await res.text();
      let body;
      try {
        body = JSON.parse(text);
      } catch {
        body = { raw: text.slice(0, 200) };
      }

      if (!res.ok) {
        console.error(`[${row.id}] HTTP ${res.status}`, body);
        fail++;
        results.push({ id: row.id, ok: false, status: res.status, body });
      } else {
        ok++;
        const st = body.status ?? "?";
        console.log(`[${row.id}] ${st}`);
        results.push({ id: row.id, ok: true, status: st });
      }
    } catch (e) {
      console.error(`[${row.id}]`, e);
      fail++;
      results.push({ id: row.id, ok: false, error: String(e) });
    }
    await new Promise((r) => setTimeout(r, delayMs));
  }

  console.log(`\nDone: ${ok} ok, ${fail} failed, ${rows.length} total`);
  process.exit(fail > 0 ? 1 : 0);
}

main();
