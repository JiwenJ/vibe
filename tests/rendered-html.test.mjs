import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

function makeRng(seed = 0x5f3759df) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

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

test("ships the complete V1 dataset and removes the old rescue economy", async () => {
  const [page, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(page, /createRun\(\)/);
  assert.match(page, /grossLoss/);
  assert.match(page, /falsePositives/);
  assert.match(page, /eventIndex === 5/);
  assert.match(page, /choiceLock\.current/);
  assert.doesNotMatch(page, /familyWatch|rescueUsed|potentialLoss|applyStatusModifiers/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);

  await access(new URL("../public/cover.png", import.meta.url));
  await assert.rejects(access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)));
});

test("run generation obeys truth, gray-event, golden-seed, and loss invariants", async () => {
  const { EVENT_TEMPLATES, PERSONAS, createBoss, createRun } = await import(
    new URL("../app/game-data.ts", import.meta.url)
  );

  assert.equal(EVENT_TEMPLATES.length, 12);
  assert.deepEqual(Object.keys(PERSONAS).sort(), ["EDC", "EDO", "ESC", "ESO", "IDC", "IDO", "ISC", "ISO"]);

  const rng = makeRng();
  const samples = 4_000;
  let golden = 0;
  const genuineCounts = { 1: 0, 2: 0, 3: 0 };
  const grayCounts = { 1: 0, 2: 0 };

  for (let sample = 0; sample < samples; sample += 1) {
    const run = createRun(rng);
    assert.equal(run.events.length, 6);
    assert.ok(run.genuineCount >= 1 && run.genuineCount <= 3);
    assert.ok(run.grayCount === 1 || run.grayCount === 2);
    assert.equal(run.events.filter((event) => event.truthKind === "genuine").length, run.genuineCount);
    assert.equal(run.events.filter((event) => event.isGray).length, run.grayCount);

    for (const event of run.events) {
      assert.equal(event.choices.length, 3);
      for (const choice of event.choices) {
        assert.ok(choice.delta <= 0 && choice.delta >= -70_000);
        if (event.isGray) assert.ok(choice.delta >= -35_000);
      }
    }

    const theoreticallyPerfect = run.events.every((event) =>
      event.choices.some((choice) => choice.delta === 0),
    );
    assert.equal(run.golden, theoreticallyPerfect);
    golden += Number(run.golden);
    genuineCounts[run.genuineCount] += 1;
    grayCounts[run.grayCount] += 1;
  }

  assert.ok(golden / samples > 0.36 && golden / samples < 0.44);
  assert.ok(genuineCounts[1] / samples > 0.21 && genuineCounts[1] / samples < 0.29);
  assert.ok(genuineCounts[2] / samples > 0.46 && genuineCounts[2] / samples < 0.54);
  assert.ok(genuineCounts[3] / samples > 0.21 && genuineCounts[3] / samples < 0.29);
  assert.ok(grayCounts[1] / samples > 0.45 && grayCounts[1] / samples < 0.55);

  for (const key of Object.keys(PERSONAS)) {
    const boss = createBoss(key, rng);
    assert.equal(boss.choices.length, 3);
    assert.deepEqual(
      boss.choices.map((choice) => choice.bossOutcome).sort(),
      ["contain", "counter", "fall"],
    );
    const deltas = Object.fromEntries(boss.choices.map((choice) => [choice.bossOutcome, choice.delta]));
    assert.equal(deltas.counter, 0);
    assert.ok(deltas.contain <= -5_000 && deltas.contain >= -35_000);
    assert.ok(deltas.fall <= -45_000 && deltas.fall >= -70_000);
  }
});
