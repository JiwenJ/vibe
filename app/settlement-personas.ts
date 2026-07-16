import type { AxisScores, BossOutcome, ResolvedEvent } from "./game-data";

export type SettlementCategory = "perfect" | "all-wrong" | "mixed";

export type SettlementPersona = {
  category: SettlementCategory;
  name: string;
  description: string;
};

type PersonaCopy = Pick<SettlementPersona, "name" | "description">;

type SettlementInput = {
  cleared: boolean;
  golden: boolean;
  completedAnswers: number;
  correctAnswers: number;
  balance: number;
  grossLoss: number;
  falsePositives: number;
  firstChoiceDelta?: number;
  scores: AxisScores;
  bossOutcome: BossOutcome | null;
  signature: string;
};

export const PERFECT_SETTLEMENT_PERSONAS: PersonaCopy[] = [
  {
    name: "满血守护者",
    description: "骗子在你面前集体失业。你不是在玩游戏，你是在辅导骗子认清现实。",
  },
  {
    name: "偏执狂的胜利",
    description: "什么都不信、什么都核验，误伤了不少真实机会，但钱没少一分——怀疑一切是你的超能力，也是你的人生哲学。",
  },
  {
    name: "见过世面的人",
    description: "8 关全过，一分未损。你不是运气好，你是真的见过这些套路。骗子遇到你，属于选错了对手。",
  },
  {
    name: "慢半拍的赢家",
    description: "每次都是最后才选，但每次都选对了。你可能让骗子等得很着急，但等到最后，钱还是你的。",
  },
  {
    name: "职业怀疑论者",
    description: "什么都要核验、什么都不轻易信。这种习惯让你在生活里可能显得有点麻烦，但在这里，它救了你 10 万。",
  },
  {
    name: "局外人视角",
    description: "你始终保持着一种奇怪的冷静，像是在旁观别人的故事。骗子最怕这种人——情绪调动不了，套路就失效了。",
  },
  {
    name: "经历过的人",
    description: "满分通关，但选项停顿的时间比别人都长。也许你不是第一次遇到这些了。",
  },
  {
    name: "骗子劝退师",
    description: "答题速度极快，骗子还没展开话术就被你识破——你可能上辈子就是骗子，所以这辈子一眼就看穿了。",
  },
  {
    name: "反应过度的幸存者",
    description: "全程如临大敌，连真实的领导消息都怀疑了三遍。最后钱没丢，但同事关系可能需要修复一下。",
  },
  {
    name: "神级防骗人",
    description: "全程零失误，骗子在你面前无从下手。",
  },
];

export const ALL_WRONG_SETTLEMENT_PERSONAS: PersonaCopy[] = [
  {
    name: "一个没学会",
    description: "同样的骗局，你被骗了两次。骗子第一次是在试探，第二次是在感谢你。",
  },
  {
    name: "程序跑完了人没了",
    description: "你核验了所有环节，最后还是被骗了。说明问题不在流程，是你在用骗子提供的证明核验骗子。",
  },
  {
    name: "骗子年度最佳客户",
    description: "标准全错，8 局无一幸免，是骗子最想遇到的人。你的选择记录差点被自动提交给全国反诈中心存档——开玩笑的，但认真的，去报个培训班吧。",
  },
  {
    name: "慷慨解囊",
    description: "每一关都主动出击，把 10 万分 8 次送了出去。骗子都不好意思催第二次。",
  },
  {
    name: "骗子最爱型",
    description: "八关全中，堪称骗子眼中的完美目标。",
  },
];

const MIXED_PERSONAS = {
  lastBreath: {
    name: "最后一口气",
    description: "10 万只剩一点点，但你活下来了。下次能不能在第 2 局就清醒？",
  },
  lucky: {
    name: "人傻钱多福",
    description: "你赌对了。不是因为你聪明，是因为骗子今天状态不好。",
  },
  suspicious: {
    name: "全员可疑",
    description: "你把所有人都当骗子，包括真正的供应商和真正的领导。偏执有时候也是一种代价。",
  },
  generousStart: {
    name: "开局豪爽",
    description: "还没热身就交了一半学费。骗子谢谢你，领导不谢谢你。",
  },
  survivor: {
    name: "打不死的小强",
    description: "被骗光过一次，靠亲友救回来，最后还是挺过去了。这叫韧性，也叫运气，希望现实里两个都有。",
  },
  grassSoldier: {
    name: "草木皆兵型",
    description: "什么都拒绝，但把真正的机会也错过了。",
  },
  familyPillar: {
    name: "家族群顶梁柱",
    description: "自己被骗，还差点把骗局转发给全家。",
  },
  familyTrouble: {
    name: "家族群大祸害",
    description: "你不只自己被骗，还差点把骗局转发给家人。家族群差一点同时破产。",
  },
  animeHero: {
    name: "二次元防骗侠",
    description: "把现实骗局当剧情，反而因为入戏太深做出正确判断。",
  },
} satisfies Record<string, PersonaCopy>;

function stableIndex(signature: string, length: number) {
  let hash = 0;
  for (const character of signature) hash = (hash * 31 + character.charCodeAt(0)) | 0;
  return Math.abs(hash) % length;
}

export function ordinaryChoiceWasCorrect(event: ResolvedEvent | undefined, selectedLabel: string) {
  if (!event) return false;
  const selected = event.choices.find((choice) => choice.label === selectedLabel);
  if (!selected || selected.falsePositive) return false;
  const validChoices = event.choices.filter((choice) => !choice.falsePositive);
  const bestDelta = Math.max(...validChoices.map((choice) => choice.delta));
  return selected.delta === bestDelta;
}

export function settlementCategory(input: Pick<SettlementInput, "cleared" | "golden" | "completedAnswers" | "correctAnswers">): SettlementCategory {
  if (input.cleared && input.golden && input.completedAnswers === 8 && input.correctAnswers === 8) {
    return "perfect";
  }
  if (!input.cleared || input.correctAnswers === 0) return "all-wrong";
  return "mixed";
}

export function selectSettlementPersona(input: SettlementInput): SettlementPersona {
  const category = settlementCategory(input);
  let copy: PersonaCopy;

  if (category === "perfect") {
    copy = PERFECT_SETTLEMENT_PERSONAS[stableIndex(input.signature, PERFECT_SETTLEMENT_PERSONAS.length)];
  } else if (category === "all-wrong") {
    copy = input.cleared
      ? ALL_WRONG_SETTLEMENT_PERSONAS[stableIndex(input.signature, ALL_WRONG_SETTLEMENT_PERSONAS.length)]
      : ALL_WRONG_SETTLEMENT_PERSONAS[1];
  } else if (input.balance <= 10_000) {
    copy = MIXED_PERSONAS.lastBreath;
  } else if ((input.firstChoiceDelta ?? 0) <= -40_000) {
    copy = MIXED_PERSONAS.generousStart;
  } else if (input.falsePositives >= 2) {
    copy = MIXED_PERSONAS.grassSoldier;
  } else if (input.falsePositives === 1) {
    copy = MIXED_PERSONAS.suspicious;
  } else if (input.scores.social >= 3 && input.grossLoss > 0) {
    copy = stableIndex(input.signature, 2) === 0 ? MIXED_PERSONAS.familyPillar : MIXED_PERSONAS.familyTrouble;
  } else if (input.bossOutcome === "counter" && input.grossLoss > 0) {
    copy = MIXED_PERSONAS.survivor;
  } else if (input.grossLoss >= 50_000) {
    copy = MIXED_PERSONAS.lucky;
  } else {
    copy = MIXED_PERSONAS.animeHero;
  }

  return {
    ...copy,
    category,
  };
}
