import assert from "node:assert/strict";
import test from "node:test";

import { bossLossForOutcome } from "../app/boss-economy.ts";
import {
  GeneratedBossError,
  normalizeWithSingleRepair,
  parseGeneratedBoss,
} from "../app/api/boss/generated-boss.ts";

function validBoss() {
  return {
    icon: "☎️",
    category: "复合身份诈骗",
    caller: "自称平台风控的熟人",
    title: "熟人和客服同时找上门",
    scene: "熟人突然发来一条紧急求助，同时所谓平台风控来电催促你共享屏幕并完成一笔验证转账。",
    choices: [
      {
        bossOutcome: "counter",
        label: "挂断后分别从通讯录和官方入口核验",
        hint: "换一条不受对方控制的路",
        result: "你独立联系熟人并找到官方客服，两个身份都当场穿帮。",
        tip: "遇到熟人借款与平台核验叠加时，必须分别通过独立渠道核实。",
        ending: "换路核验，骗局穿帮",
      },
      {
        bossOutcome: "contain",
        label: "拒绝共享屏幕但先支付小额验证金",
        hint: "守住了一半边界",
        result: "你没有泄露账户画面，但小额验证金仍然进入骗子账户。",
        tip: "拒绝屏幕共享的同时，也不要进行任何所谓验证转账。",
        ending: "及时止损，仍有代价",
      },
      {
        bossOutcome: "fall",
        label: "按对方指示共享屏幕并完成转账",
        hint: "紧急感让流程显得合理",
        result: "验证码和账户信息被同步看见，资金随即被转走。",
        tip: "官方人员不会要求通过共享屏幕读取验证码或指导转账。",
        ending: "盲区被击中",
      },
    ],
  };
}

test("a missing choice tip is filled locally without a second model request", async () => {
  const generated = validBoss();
  delete generated.choices[1].tip;
  let repairCalls = 0;

  const boss = await normalizeWithSingleRepair(
    JSON.stringify(generated),
    "EDC",
    94_000,
    async () => {
      repairCalls += 1;
      return JSON.stringify(validBoss());
    },
  );

  assert.equal(repairCalls, 0);
  assert.equal(boss.choices.length, 3);
  assert.ok(boss.choices.every((choice) => choice.tip.trim().length > 0));
});

test("an invalid core field triggers exactly one targeted repair", async () => {
  const generated = validBoss();
  delete generated.choices[0].result;
  const calls = [];

  const boss = await normalizeWithSingleRepair(
    JSON.stringify(generated),
    "EDC",
    94_000,
    async (reason, previousContent) => {
      calls.push({ reason, previousContent });
      return JSON.stringify(validBoss());
    },
  );

  assert.equal(calls.length, 1);
  assert.match(calls[0].reason, /choices\[0\]\.result 缺失/);
  assert.match(calls[0].previousContent, /复合身份诈骗/);
  assert.equal(boss.choices.length, 3);
});

test("malformed JSON gets one repair attempt", async () => {
  let repairCalls = 0;
  const boss = await normalizeWithSingleRepair("{", "EDC", 94_000, async (reason) => {
    repairCalls += 1;
    assert.match(reason, /JSON 不完整/);
    return JSON.stringify(validBoss());
  });

  assert.equal(repairCalls, 1);
  assert.equal(boss.sceneType, "boss");
});

test("a failed repair is returned after one attempt and never loops", async () => {
  const generated = validBoss();
  delete generated.choices[2].ending;
  let repairCalls = 0;

  await assert.rejects(
    normalizeWithSingleRepair(
      JSON.stringify(generated),
      "EDC",
      94_000,
      async () => {
        repairCalls += 1;
        return JSON.stringify(generated);
      },
    ),
    (error) => error instanceof GeneratedBossError && /choices\[2\]\.ending 缺失/.test(error.message),
  );
  assert.equal(repairCalls, 1);
});

test("a complete response still validates directly", () => {
  const boss = parseGeneratedBoss(JSON.stringify(validBoss()), "EDC", 94_000);
  assert.equal(boss.choices.length, 3);
  assert.deepEqual(
    new Set(boss.choices.map((choice) => choice.bossOutcome)),
    new Set(["counter", "contain", "fall"]),
  );
});

test("Boss losses are repriced from the balance that actually enters day eight", () => {
  assert.equal(bossLossForOutcome("counter", 29_000), 0);
  assert.equal(bossLossForOutcome("contain", 29_000), -6_000);
  assert.equal(bossLossForOutcome("fall", 29_000), -29_000);
  assert.equal(bossLossForOutcome("contain", 94_000), -19_000);
  assert.equal(bossLossForOutcome("fall", 94_000), -66_000);
  assert.equal(bossLossForOutcome("fall", 0), 0);
});
