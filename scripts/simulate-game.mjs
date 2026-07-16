#!/usr/bin/env node

import assert from "node:assert/strict";

const DEFAULT_RUNS = 100_000;
const DEFAULT_SEED = "anti-fraud-roguelike-v1";
const INITIAL_BALANCE = 100_000;
const DAYS_PER_RUN = 7;
const RUN_SCENE_TYPES = new Set(["choice", "video", "audio", "chat", "sms"]);
const RUN_SCENE_SEQUENCE = Object.freeze([
  "video",
  "sms",
  "chat",
  "audio",
  "choice",
  "choice",
  "video",
]);

// These are deliberately kept together: they are behavioral assumptions, not
// measured player skill, and should be recalibrated when play-test data exists.
const STRATEGY_CALIBRATION = Object.freeze({
  novice: Object.freeze({
    regularRankDecay: 0.55,
    grayRankDecay: 0.82,
  }),
  skilled: Object.freeze({
    regularRankDecay: 0.18,
    grayRankDecay: 0.45,
  }),
});

const STRATEGY_NAMES = Object.freeze(["random", "novice", "skilled"]);

function usage() {
  return `Usage: npm run simulate -- [options]

Options:
  --runs <n>            Number of generated runs (default: ${DEFAULT_RUNS})
  --seed <value>        Deterministic seed (default: ${DEFAULT_SEED})
  --format <mode>       both, text, or json (default: both)
  --json                Alias for --format json
  --text                Alias for --format text
  --help                Show this help
`;
}

function parseArgs(argv) {
  const options = {
    runs: DEFAULT_RUNS,
    seed: DEFAULT_SEED,
    format: "both",
  };

  for (let index = 0; index < argv.length; index += 1) {
    const rawArgument = argv[index];
    const separator = rawArgument.indexOf("=");
    const argument = separator === -1 ? rawArgument : rawArgument.slice(0, separator);
    const inlineValue = separator === -1 ? undefined : rawArgument.slice(separator + 1);
    const readValue = () => {
      if (inlineValue !== undefined) return inlineValue;
      index += 1;
      assert.ok(index < argv.length, `${argument} requires a value`);
      return argv[index];
    };

    switch (argument) {
      case "--runs":
        options.runs = Number(readValue());
        break;
      case "--seed":
        options.seed = String(readValue());
        break;
      case "--format":
        options.format = String(readValue());
        break;
      case "--json":
        options.format = "json";
        break;
      case "--text":
        options.format = "text";
        break;
      case "--help":
      case "-h":
        process.stdout.write(usage());
        process.exit(0);
        break;
      default:
        throw new Error(`Unknown argument: ${rawArgument}\n\n${usage()}`);
    }
  }

  assert.ok(Number.isSafeInteger(options.runs) && options.runs > 0, "--runs must be a positive integer");
  assert.ok(options.seed.length > 0, "--seed must not be empty");
  assert.ok(["both", "text", "json"].includes(options.format), "--format must be both, text, or json");
  return options;
}

function hashSeed(value) {
  let hash = 0x811c9dc5;
  for (const character of String(value)) {
    hash ^= character.codePointAt(0);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function makeRng(seed) {
  let state = typeof seed === "number" ? seed >>> 0 : hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function derivedRng(seed, runIndex, streamName) {
  return makeRng(hashSeed(`${seed}:${runIndex}:${streamName}`));
}

function eventName(event, day) {
  return event.id ?? event.title ?? `day-${day}`;
}

function validateRun(run, runIndex) {
  const prefix = `run ${runIndex + 1}`;
  assert.ok(run && typeof run === "object", `${prefix}: createRun() must return an object`);
  assert.ok(Array.isArray(run.events), `${prefix}: events must be an array`);
  assert.equal(run.events.length, DAYS_PER_RUN, `${prefix}: every run must contain exactly ${DAYS_PER_RUN} events`);
  assert.deepEqual(
    run.events.map((event) => event?.sceneType),
    RUN_SCENE_SEQUENCE,
    `${prefix}: days 1-7 must follow the fixed video/sms/chat/audio/choice/choice/video sequence`,
  );
  assert.equal(run.events[0]?.sceneType, "video", `${prefix}: day 1 must be the video event`);
  assert.equal(run.events[0]?.id, "video-call-scam", `${prefix}: day 1 must use the fixed video scenario`);
  assert.equal(run.events[1]?.id, "sms-phishing", `${prefix}: day 2 must use the fixed SMS scenario`);
  assert.equal(run.events[2]?.id, "wechat-scam", `${prefix}: day 3 must use the fixed chat scenario`);
  assert.equal(run.events[3]?.id, "voice-call-scam", `${prefix}: day 4 must use the fixed audio scenario`);
  assert.equal(run.events[6]?.sceneType, "video", `${prefix}: day 7 must be the video event`);
  assert.equal(run.events[6]?.id, "video-call-scam", `${prefix}: day 7 must use the fixed video scenario`);

  let genuineCount = 0;
  let grayCount = 0;

  run.events.forEach((event, eventIndex) => {
    const name = eventName(event, eventIndex + 1);
    assert.ok(event && typeof event === "object", `${prefix}/${name}: event must be an object`);
    assert.ok(
      event.truthKind === "scam" || event.truthKind === "genuine",
      `${prefix}/${name}: truthKind must be scam or genuine`,
    );
    assert.ok(RUN_SCENE_TYPES.has(event.sceneType), `${prefix}/${name}: sceneType must be a known ordinary scene type`);
    assert.equal(typeof event.isGray, "boolean", `${prefix}/${name}: isGray must be boolean`);
    assert.ok(Array.isArray(event.choices) && event.choices.length > 0, `${prefix}/${name}: choices must not be empty`);

    genuineCount += Number(event.truthKind === "genuine");
    grayCount += Number(event.isGray);

    event.choices.forEach((choice, choiceIndex) => {
      const choiceName = choice?.label ?? `choice-${choiceIndex + 1}`;
      assert.ok(choice && typeof choice === "object", `${prefix}/${name}/${choiceName}: choice must be an object`);
      assert.ok(Number.isFinite(choice.delta), `${prefix}/${name}/${choiceName}: delta must be finite`);
      assert.ok(
        choice.delta >= -70_000 && choice.delta <= 0,
        `${prefix}/${name}/${choiceName}: ordinary delta ${choice.delta} must be in [-70000, 0]`,
      );
      if (event.isGray) {
        assert.ok(
          choice.delta >= -35_000,
          `${prefix}/${name}/${choiceName}: gray-event delta ${choice.delta} must be >= -35000`,
        );
      }
    });
  });

  assert.ok(genuineCount >= 1 && genuineCount <= 2, `${prefix}: genuineCount ${genuineCount} must be in [1, 2]`);
  assert.ok(grayCount >= 1 && grayCount <= 2, `${prefix}: grayCount ${grayCount} must be in [1, 2]`);
  assert.equal(run.genuineCount, genuineCount, `${prefix}: declared genuineCount must match events`);
  assert.equal(run.grayCount, grayCount, `${prefix}: declared grayCount must match events`);

  const hasZeroLossPathEveryDay = run.events.every((event) =>
    event.choices.some((choice) => choice.delta === 0),
  );
  assert.equal(
    run.golden,
    hasZeroLossPathEveryDay,
    `${prefix}: golden must be exactly equivalent to every event having at least one zero-loss choice`,
  );

  return { genuineCount, grayCount };
}

function normalize(weights) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  assert.ok(total > 0, "choice weights must have positive mass");
  return weights.map((weight) => weight / total);
}

function rankWeights(choiceCount, strategyName, isGray) {
  assert.ok(choiceCount > 0, "choiceCount must be positive");
  if (strategyName === "random") {
    return Array.from({ length: choiceCount }, () => 1 / choiceCount);
  }

  const calibration = STRATEGY_CALIBRATION[strategyName];
  assert.ok(calibration, `unknown strategy: ${strategyName}`);
  const decay = isGray ? calibration.grayRankDecay : calibration.regularRankDecay;
  return normalize(Array.from({ length: choiceCount }, (_, rank) => decay ** rank));
}

function choiceDistribution(event, strategyName) {
  const rankedChoices = event.choices
    .map((choice) => ({ choice, delta: choice.delta }))
    .sort((left, right) => right.delta - left.delta);
  const weights = rankWeights(rankedChoices.length, strategyName, event.isGray);
  const distribution = [];

  // Equal-loss choices share the total probability mass of their occupied
  // ranks. This keeps policy probabilities independent of authoring order.
  for (let start = 0; start < rankedChoices.length; ) {
    let end = start + 1;
    while (end < rankedChoices.length && rankedChoices[end].delta === rankedChoices[start].delta) {
      end += 1;
    }
    const groupMass = weights.slice(start, end).reduce((sum, weight) => sum + weight, 0);
    const choiceProbability = groupMass / (end - start);
    for (let index = start; index < end; index += 1) {
      distribution.push({
        choice: rankedChoices[index].choice,
        probability: choiceProbability,
      });
    }
    start = end;
  }

  return distribution;
}

function sampleDistribution(distribution, rng) {
  const threshold = rng();
  let cumulative = 0;
  for (const entry of distribution) {
    cumulative += entry.probability;
    if (threshold < cumulative) return entry.choice;
  }
  return distribution.at(-1).choice;
}

function simulateStrategy(events, strategyName, rng) {
  const distributions = events.map((event) => choiceDistribution(event, strategyName));
  const theoreticalZeroLossProbability = distributions.reduce((runProbability, distribution) => {
    const eventProbability = distribution
      .filter(({ choice }) => choice.delta === 0)
      .reduce((sum, { probability }) => sum + probability, 0);
    return runProbability * eventProbability;
  }, 1);

  let balance = INITIAL_BALANCE;
  let bankruptcyDay = null;
  let realizedZeroLoss = true;

  for (let dayIndex = 0; dayIndex < events.length; dayIndex += 1) {
    const choice = sampleDistribution(distributions[dayIndex], rng);
    realizedZeroLoss &&= choice.delta === 0;
    balance = Math.max(0, balance + choice.delta);
    if (balance <= 0) {
      bankruptcyDay = dayIndex + 1;
      break;
    }
  }

  return {
    balance,
    bankruptcyDay,
    bossReached: bankruptcyDay === null,
    realizedZeroLoss,
    theoreticalZeroLossProbability,
  };
}

function emptyDistribution(keys) {
  return Object.fromEntries(keys.map((key) => [String(key), 0]));
}

function emptyStrategyAccumulator() {
  return {
    bossReached: 0,
    endingBalanceTotal: 0,
    bossArrivalBalanceTotal: 0,
    bankruptcyDays: emptyDistribution(Array.from({ length: DAYS_PER_RUN }, (_, index) => index + 1)),
    realizedZeroLoss: 0,
    theoreticalZeroLossProbabilityTotal: 0,
  };
}

function rate(count, total) {
  return total === 0 ? 0 : count / total;
}

function withRates(distribution, total) {
  return Object.fromEntries(
    Object.entries(distribution).map(([key, count]) => [key, { count, rate: rate(count, total) }]),
  );
}

function finalizeStrategy(accumulator, runCount) {
  const bankruptcies = Object.values(accumulator.bankruptcyDays).reduce((sum, count) => sum + count, 0);
  return {
    bossReached: {
      count: accumulator.bossReached,
      rate: rate(accumulator.bossReached, runCount),
    },
    averageBalance: accumulator.endingBalanceTotal / runCount,
    averageBalanceAtBoss:
      accumulator.bossReached === 0
        ? null
        : accumulator.bossArrivalBalanceTotal / accumulator.bossReached,
    bankruptcyDayDistribution: {
      ...withRates(accumulator.bankruptcyDays, runCount),
      none: {
        count: runCount - bankruptcies,
        rate: rate(runCount - bankruptcies, runCount),
      },
    },
    realizedZeroLoss: {
      count: accumulator.realizedZeroLoss,
      rate: rate(accumulator.realizedZeroLoss, runCount),
    },
    theoreticalZeroLossRate:
      accumulator.theoreticalZeroLossProbabilityTotal / runCount,
  };
}

function percentage(value) {
  return `${(value * 100).toFixed(3)}%`;
}

function integer(value) {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 }).format(value);
}

function money(value) {
  return `¥${new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 }).format(value)}`;
}

function formatDistribution(distribution) {
  return Object.entries(distribution)
    .map(([key, value]) => `${key}=${integer(value.count)} (${percentage(value.rate)})`)
    .join("，");
}

function formatText(result) {
  const lines = [
    "反诈肉鸽 Monte Carlo",
    `seed=${result.meta.seed}，runs=${integer(result.meta.runs)}，templates=${result.meta.templateCount}`,
    "",
    "生成分布",
    `  黄金局率：${percentage(result.generation.golden.rate)} (${integer(result.generation.golden.count)}/${integer(result.meta.runs)})`,
    `  genuineCount：${formatDistribution(result.generation.genuineCountDistribution)}`,
    `  grayCount：${formatDistribution(result.generation.grayCountDistribution)}`,
    "",
    "策略结果（平均余额含破产局；破产余额按 ¥0 计）",
  ];

  for (const strategyName of STRATEGY_NAMES) {
    const strategy = result.strategies[strategyName];
    lines.push(
      `  ${strategyName}`,
      `    抵达 Boss：${percentage(strategy.bossReached.rate)} (${integer(strategy.bossReached.count)}/${integer(result.meta.runs)})`,
      `    平均余额：${money(strategy.averageBalance)}；抵达者平均余额：${strategy.averageBalanceAtBoss === null ? "n/a" : money(strategy.averageBalanceAtBoss)}`,
      `    破产日：${formatDistribution(strategy.bankruptcyDayDistribution)}`,
      `    理论零损率：${percentage(strategy.theoreticalZeroLossRate)}；实测零损率：${percentage(strategy.realizedZeroLoss.rate)}`,
    );
  }

  lines.push(
    "",
    "注：理论零损率对每局事件精确累乘策略选中 delta=0 的概率，再对生成局取均值；灰区使用更平坦的损失排名分布。",
  );
  return lines.join("\n");
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const gameDataUrl = new URL("../app/game-data.ts", import.meta.url);
  const { createRun, EVENT_TEMPLATES } = await import(gameDataUrl.href);

  assert.equal(typeof createRun, "function", "game-data.ts must export createRun(rng)");
  assert.ok(Array.isArray(EVENT_TEMPLATES), "game-data.ts must export EVENT_TEMPLATES as an array");
  assert.ok(EVENT_TEMPLATES.length > 0, "EVENT_TEMPLATES must not be empty");

  const golden = { count: 0 };
  const genuineCountDistribution = emptyDistribution([1, 2]);
  const grayCountDistribution = emptyDistribution([1, 2]);
  const accumulators = Object.fromEntries(
    STRATEGY_NAMES.map((strategyName) => [strategyName, emptyStrategyAccumulator()]),
  );

  for (let runIndex = 0; runIndex < options.runs; runIndex += 1) {
    const run = createRun(derivedRng(options.seed, runIndex, "deck"));
    const counts = validateRun(run, runIndex);
    golden.count += Number(run.golden);
    genuineCountDistribution[String(counts.genuineCount)] += 1;
    grayCountDistribution[String(counts.grayCount)] += 1;

    for (const strategyName of STRATEGY_NAMES) {
      const simulation = simulateStrategy(
        run.events,
        strategyName,
        derivedRng(options.seed, runIndex, strategyName),
      );
      const accumulator = accumulators[strategyName];
      accumulator.bossReached += Number(simulation.bossReached);
      accumulator.endingBalanceTotal += simulation.balance;
      accumulator.realizedZeroLoss += Number(simulation.realizedZeroLoss);
      accumulator.theoreticalZeroLossProbabilityTotal += simulation.theoreticalZeroLossProbability;
      if (simulation.bossReached) {
        accumulator.bossArrivalBalanceTotal += simulation.balance;
      } else {
        accumulator.bankruptcyDays[String(simulation.bankruptcyDay)] += 1;
      }
    }
  }

  const result = {
    meta: {
      seed: options.seed,
      runs: options.runs,
      initialBalance: INITIAL_BALANCE,
      daysPerRun: DAYS_PER_RUN,
      templateCount: EVENT_TEMPLATES.length,
      node: process.version,
    },
    calibration: STRATEGY_CALIBRATION,
    generation: {
      golden: {
        count: golden.count,
        rate: rate(golden.count, options.runs),
      },
      genuineCountDistribution: withRates(genuineCountDistribution, options.runs),
      grayCountDistribution: withRates(grayCountDistribution, options.runs),
    },
    strategies: Object.fromEntries(
      STRATEGY_NAMES.map((strategyName) => [
        strategyName,
        finalizeStrategy(accumulators[strategyName], options.runs),
      ]),
    ),
  };

  if (options.format === "text" || options.format === "both") {
    process.stdout.write(`${formatText(result)}\n`);
  }
  if (options.format === "both") {
    process.stdout.write("\nJSON\n");
  }
  if (options.format === "json" || options.format === "both") {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  }
}

main().catch((error) => {
  process.stderr.write(`${error.stack ?? error.message ?? String(error)}\n`);
  process.exitCode = 1;
});
