import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the anti-scam game intro", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>完蛋！我被骗子包围了！<\/title>/);
  assert.match(html, /7 日防骗生存肉鸽/);
  assert.match(html, /领取 ¥100,000/);
  assert.match(html, /8 种反诈人格/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|Your site is taking shape/i);
});

test("ships the full local game dataset and removes starter assets", async () => {
  const [data, page, packageJson] = await Promise.all([
    readFile(new URL("../app/game-data.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  const eventIds = data.match(/id: "(?!boss-)[^"]+"/g) ?? [];
  assert.ok(eventIds.length >= 12, "needs at least 12 ordinary events");

  for (const key of ["TER", "TES", "TIR", "TIS", "GER", "GES", "GIR", "GIS"]) {
    assert.match(data, new RegExp(`\\b${key}: \\{`));
    assert.match(data, new RegExp(`id: "boss-${key.toLowerCase()}"`));
  }

  assert.match(page, /slice\(0, 6\)/);
  assert.match(page, /eventIndex === 5/);
  assert.match(page, /familyWatch/);
  assert.match(page, /choiceLock\.current/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);

  await access(new URL("../public/cover.png", import.meta.url));
  await assert.rejects(access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)));
});
