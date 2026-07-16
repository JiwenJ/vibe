import type {
  AxisScores,
  BossEvent,
  BossOutcome,
  PersonaKey,
} from "../../game-data";

const ZERO_TRAITS: AxisScores = { evidence: 0, social: 0, observe: 0 };
const OUTCOMES: BossOutcome[] = ["counter", "contain", "fall"];

const FALLBACK_TIPS: Record<BossOutcome, string> = {
  counter: "立即停止当前流程，通过自己查找的官方入口或熟悉的独立联系方式核验对方身份与事项。",
  contain: "守住验证码、屏幕共享、银行卡信息和转账边界，保存记录后再从官方渠道复核。",
  fall: "遇到催促转账、索要验证码或要求屏幕共享时立即中止，并改用独立渠道核验。",
};

export class GeneratedBossError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeneratedBossError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function textField(
  record: Record<string, unknown>,
  key: string,
  maximumLength: number,
  path = key,
): string {
  const value = record[key];
  if (typeof value !== "string") {
    throw new GeneratedBossError(`专属 Boss 字段 ${path} 缺失`);
  }

  const normalized = value.trim().replace(/\s+/g, " ");
  if (!normalized || normalized.length > maximumLength) {
    throw new GeneratedBossError(`专属 Boss 字段 ${path} 长度不合法`);
  }
  return normalized;
}

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
}

function lossFor(outcome: BossOutcome, balance: number): number {
  if (outcome === "counter") return 0;

  const ratio = outcome === "contain" ? 0.2 : 0.7;
  const minimum = outcome === "contain" ? 5_000 : 45_000;
  const maximum = outcome === "contain" ? 35_000 : 70_000;
  const rounded = Math.round((balance * ratio) / 1_000) * 1_000;
  return -Math.min(maximum, Math.max(minimum, rounded));
}

/**
 * A missing educational tip should never block the whole finale. The story,
 * choices and outcomes still come from the generated response; only an absent
 * tip receives a conservative, outcome-specific safety fallback.
 */
export function repairMissingChoiceTips(raw: unknown): unknown {
  if (!isRecord(raw) || !Array.isArray(raw.choices)) return raw;

  return {
    ...raw,
    choices: raw.choices.map((choice) => {
      if (!isRecord(choice) || !OUTCOMES.includes(choice.bossOutcome as BossOutcome)) {
        return choice;
      }

      const tip = choice.tip;
      if (typeof tip === "string" && tip.trim()) return choice;
      return {
        ...choice,
        tip: FALLBACK_TIPS[choice.bossOutcome as BossOutcome],
      };
    }),
  };
}

export function normalizeGeneratedBoss(
  raw: unknown,
  personaKey: PersonaKey,
  balance: number,
): BossEvent {
  if (!isRecord(raw)) {
    throw new GeneratedBossError("生成服务没有返回合法内容");
  }

  const rawChoices = raw.choices;
  if (!Array.isArray(rawChoices) || rawChoices.length !== 3) {
    throw new GeneratedBossError("专属 Boss 必须包含三个选项");
  }

  const seenOutcomes = new Set<BossOutcome>();
  const choices = rawChoices.map((value, index) => {
    if (!isRecord(value) || !OUTCOMES.includes(value.bossOutcome as BossOutcome)) {
      throw new GeneratedBossError(`专属 Boss 选项 choices[${index}] 缺少合法结果`);
    }

    const bossOutcome = value.bossOutcome as BossOutcome;
    if (seenOutcomes.has(bossOutcome)) {
      throw new GeneratedBossError("专属 Boss 选项结果重复");
    }
    seenOutcomes.add(bossOutcome);
    const path = `choices[${index}]`;

    return {
      id: `ai-${personaKey.toLowerCase()}-${bossOutcome}`,
      label: textField(value, "label", 72, `${path}.label`),
      hint: textField(value, "hint", 72, `${path}.hint`),
      result: textField(value, "result", 260, `${path}.result`),
      tip: textField(value, "tip", 180, `${path}.tip`),
      delta: lossFor(bossOutcome, balance),
      traits: ZERO_TRAITS,
      bossOutcome,
      ending: textField(value, "ending", 72, `${path}.ending`),
    };
  });

  if (seenOutcomes.size !== OUTCOMES.length) {
    throw new GeneratedBossError("专属 Boss 必须同时包含反杀、止损和沦陷结局");
  }

  return {
    id: `ai-boss-${personaKey.toLowerCase()}`,
    sceneType: "boss",
    icon: textField(raw, "icon", 12),
    category: textField(raw, "category", 36),
    caller: textField(raw, "caller", 60),
    title: textField(raw, "title", 72),
    scene: textField(raw, "scene", 360),
    truthLabel: "真相揭晓 · 这是为你定制的专属骗局",
    choices: shuffled(choices),
  };
}

export function parseGeneratedBoss(
  content: string,
  personaKey: PersonaKey,
  balance: number,
): BossEvent {
  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch {
    throw new GeneratedBossError("终局生成服务返回的 JSON 不完整");
  }

  return normalizeGeneratedBoss(repairMissingChoiceTips(raw), personaKey, balance);
}

export async function normalizeWithSingleRepair(
  content: string,
  personaKey: PersonaKey,
  balance: number,
  repair: (reason: string, previousContent: string) => Promise<string>,
): Promise<BossEvent> {
  try {
    return parseGeneratedBoss(content, personaKey, balance);
  } catch (error) {
    if (!(error instanceof GeneratedBossError)) throw error;
    const repairedContent = await repair(error.message, content);
    return parseGeneratedBoss(repairedContent, personaKey, balance);
  }
}
