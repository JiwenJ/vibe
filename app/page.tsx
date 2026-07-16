"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { bossLossForOutcome } from "./boss-economy";
import {
  PERSONAS,
  createRun,
  personaKeyFromScores,
  type AxisScores,
  type BossChoice,
  type BossEvent,
  type BossOutcome,
  type MarkId,
  type PersonaKey,
  type ResolvedChoice,
  type ResolvedEvent,
  type SceneType,
  type TruthKind,
} from "./game-data";
import { ordinaryChoiceWasCorrect, selectSettlementPersona } from "./settlement-personas";

type Phase = "intro" | "event" | "boss" | "result";

type Outcome = {
  truthLabel: string;
  result: string;
  tip: string;
  delta: number;
  after: number;
  bossOutcome?: BossOutcome;
  ending?: string;
};

type HistoryItem = {
  day: number;
  sceneType: Exclude<SceneType, "boss">;
  title: string;
  choice: string;
  delta: number;
  after: number;
  traits: AxisScores;
};

type BossApiResponse = {
  boss?: BossEvent;
  code?: string;
  error?: string;
};

type BossGenerationSnapshot = {
  scores: AxisScores;
  marks: MarkId[];
  balance: number;
  grossLoss: number;
  falsePositives: number;
  history: HistoryItem[];
};

type SimulatedBossRun = BossGenerationSnapshot & {
  events: ResolvedEvent[];
  golden: boolean;
  personaKey: PersonaKey;
  bossPersonaKey: PersonaKey;
  bossSnapshot: BossGenerationSnapshot;
};

const INITIAL_BALANCE = 100_000;
const INITIAL_SCORES: AxisScores = { evidence: 0, social: 0, observe: 0 };
const GAME_BRAND = "孤注一掷";
const DEV_SHORTCUTS_ENABLED = false;

const moneyFormatter = new Intl.NumberFormat("zh-CN", {
  maximumFractionDigits: 0,
});

function money(value: number) {
  return `¥${moneyFormatter.format(Math.max(0, Math.round(value)))}`;
}

function signedMoney(value: number) {
  if (value === 0) return "¥0";
  return `${value > 0 ? "+" : "−"}${money(Math.abs(value))}`;
}

function axisWidth(score: number) {
  return `${Math.min(92, Math.max(8, 50 + score * 7))}%`;
}

function markNarrative(mark: MarkId, truthKind: TruthKind | "boss") {
  const genuine = truthKind === "genuine";

  const copy: Record<MarkId, [string, string]> = {
    infoLeak: [
      "这次对方核对得出更多与你有关的细节，准确得让人很难只凭来电内容下判断。",
      "这次对方顺口说出更多与你有关的细节，整段话因此显得格外像真的。",
    ],
    socialAudit: [
      "你熟悉的求证渠道很快给出一条旁证，不过最终决定仍得由你自己做。",
      "你习惯找人求证，对方似乎也准备好了能在群聊里站得住脚的说法。",
    ],
    cautious: [
      "前几天留下的警觉，让每一个看似正常的细节也多了一层可疑的影子。",
      "前几天留下的警觉正在提醒你：越像真的，越值得慢半拍。",
    ],
    deviceExposed: [
      "设备里残留的弹窗和提醒混在一起，让这次联系显得比原本更嘈杂。",
      "设备上的异常提醒又亮了一次，对方的话恰好能解释它，巧得让人不安。",
    ],
  };

  return copy[mark][genuine ? 0 : 1];
}

function sceneWithMarks(
  scene: string,
  marks: MarkId[],
  truthKind: TruthKind | "boss",
) {
  if (marks.length === 0) return scene;
  return `${scene} ${marks.map((mark) => markNarrative(mark, truthKind)).join(" ")}`;
}

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function simulateRandomRunToBoss(): SimulatedBossRun {
  for (let attempt = 0; attempt < 250; attempt += 1) {
    const run = createRun();
    let balance = INITIAL_BALANCE;
    let scores = { ...INITIAL_SCORES };
    let marks: MarkId[] = [];
    let grossLoss = 0;
    let falsePositives = 0;
    const history: HistoryItem[] = [];
    let lastTraits = INITIAL_SCORES;
    let survived = true;
    let bossPersonaKey: PersonaKey | null = null;
    let bossSnapshot: BossGenerationSnapshot | null = null;

    for (const [eventIndex, event] of run.events.entries()) {
      const survivableChoices = event.choices.filter((choice) => balance + choice.delta > 0);
      if (survivableChoices.length === 0) {
        survived = false;
        break;
      }

      const selected = randomItem(survivableChoices);
      balance = Math.max(0, balance + selected.delta);
      scores = {
        evidence: scores.evidence + selected.traits.evidence,
        social: scores.social + selected.traits.social,
        observe: scores.observe + selected.traits.observe,
      };
      lastTraits = selected.traits;
      grossLoss += selected.delta < 0 ? Math.abs(selected.delta) : 0;
      falsePositives += selected.falsePositive ? 1 : 0;

      if (selected.mark && !marks.includes(selected.mark) && marks.length < 2) {
        marks = [...marks, selected.mark];
      }

      history.push({
        day: eventIndex + 1,
        sceneType: event.sceneType,
        title: event.title,
        choice: selected.label,
        delta: selected.delta,
        after: balance,
        traits: selected.traits,
      });

      if (eventIndex === 5) {
        bossPersonaKey = personaKeyFromScores(scores, lastTraits);
        bossSnapshot = {
          scores: { ...scores },
          marks: [...marks],
          balance,
          grossLoss,
          falsePositives,
          history: [...history],
        };
      }
    }

    if (survived && history.length === 7 && balance > 0 && bossPersonaKey && bossSnapshot) {
      return {
        events: run.events,
        golden: run.golden,
        personaKey: personaKeyFromScores(scores, lastTraits),
        scores,
        marks,
        balance,
        grossLoss,
        falsePositives,
        history,
        bossPersonaKey,
        bossSnapshot,
      };
    }
  }

  throw new Error("无法生成可抵达第八天的随机对局");
}

export default function Home() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [deck, setDeck] = useState<ResolvedEvent[]>([]);
  const [golden, setGolden] = useState(false);
  const [eventIndex, setEventIndex] = useState(0);
  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [scores, setScores] = useState<AxisScores>(INITIAL_SCORES);
  const [marks, setMarks] = useState<MarkId[]>([]);
  const [sceneMarks, setSceneMarks] = useState<MarkId[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [grossLoss, setGrossLoss] = useState(0);
  const [falsePositives, setFalsePositives] = useState(0);
  const [lockedPersona, setLockedPersona] = useState<PersonaKey | null>(null);
  const [boss, setBoss] = useState<BossEvent | null>(null);
  const [bossLoading, setBossLoading] = useState(false);
  const [bossError, setBossError] = useState<string | null>(null);
  const [bossFastPreview, setBossFastPreview] = useState(false);
  const [bossRetryReady, setBossRetryReady] = useState(false);
  const [bossOutcome, setBossOutcome] = useState<BossOutcome | null>(null);
  const [bossResult, setBossResult] = useState<Outcome | null>(null);
  const [copied, setCopied] = useState(false);
  const [wechatStage, setWechatStage] = useState(0);
  const choiceLock = useRef(false);
  const bossGenerationId = useRef(0);
  const bossGenerationSnapshot = useRef<BossGenerationSnapshot | null>(null);
  const bossGenerationPersona = useRef<PersonaKey | null>(null);

  const currentEvent = deck[eventIndex];
  const persona = lockedPersona ? PERSONAS[lockedPersona] : null;
  const currentScenario = phase === "boss" ? boss : currentEvent;
  const day = phase === "boss" || phase === "result" ? 8 : eventIndex + 1;
  const reachedBoss = phase === "boss" || bossOutcome !== null;
  const correctAnswers = useMemo(
    () => history.reduce(
      (count, item, index) => count + Number(ordinaryChoiceWasCorrect(deck[index], item.choice)),
      0,
    ) + Number(bossOutcome === "counter"),
    [bossOutcome, deck, history],
  );
  const completedAnswers = history.length + Number(bossOutcome !== null);
  const settlementPersona = useMemo(
    () => selectSettlementPersona({
      cleared: bossOutcome !== null,
      golden,
      completedAnswers,
      correctAnswers,
      balance,
      grossLoss,
      falsePositives,
      firstChoiceDelta: history[0]?.delta,
      scores,
      bossOutcome,
      signature: `${lockedPersona ?? "none"}|${history.map((item) => item.choice).join("|")}|${bossOutcome ?? "none"}`,
    }),
    [balance, bossOutcome, completedAnswers, correctAnswers, falsePositives, golden, grossLoss, history, lockedPersona, scores],
  );

  const mostDefiningChoices = useMemo(
    () =>
      [...history]
        .sort(
          (left, right) =>
            Math.abs(right.traits.evidence) +
              Math.abs(right.traits.social) +
              Math.abs(right.traits.observe) -
            (Math.abs(left.traits.evidence) +
              Math.abs(left.traits.social) +
              Math.abs(left.traits.observe)),
        )
        .slice(0, 2),
    [history],
  );

  useEffect(() => {
    if (phase !== "event" || currentEvent?.sceneType !== "chat" || outcome) return;

    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const stageTimer = window.setTimeout(() => setWechatStage(4), 0);
      return () => window.clearTimeout(stageTimer);
    }

    const stageTimer = window.setTimeout(() => setWechatStage(0), 0);
    return () => window.clearTimeout(stageTimer);
  }, [currentEvent?.id, currentEvent?.sceneType, eventIndex, outcome, phase]);

  function scrollHome() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startGame() {
    const run = createRun();
    setDeck(run.events.slice(0, 7));
    setGolden(run.golden);
    setEventIndex(0);
    setBalance(INITIAL_BALANCE);
    setScores(INITIAL_SCORES);
    setMarks([]);
    setSceneMarks([]);
    setOutcome(null);
    setHistory([]);
    setGrossLoss(0);
    setFalsePositives(0);
    setLockedPersona(null);
    setBoss(null);
    setBossLoading(false);
    setBossError(null);
    setBossFastPreview(false);
    setBossRetryReady(false);
    setBossOutcome(null);
    setBossResult(null);
    setCopied(false);
    setWechatStage(0);
    choiceLock.current = false;
    bossGenerationId.current += 1;
    bossGenerationSnapshot.current = null;
    bossGenerationPersona.current = null;
    setPhase("event");
    scrollHome();
  }

  function skipToFifthQuestion() {
    const run = createRun();
    let simulatedBalance = INITIAL_BALANCE;
    let simulatedScores = { ...INITIAL_SCORES };
    let simulatedMarks: MarkId[] = [];
    let simulatedGrossLoss = 0;
    let simulatedFalsePositives = 0;

    const simulatedHistory = run.events.slice(0, 4).map((event, index) => {
      const selected = event.choices.reduce((best, choice) => (
        choice.delta > best.delta ? choice : best
      ));
      simulatedBalance = Math.max(0, simulatedBalance + selected.delta);
      simulatedScores = {
        evidence: simulatedScores.evidence + selected.traits.evidence,
        social: simulatedScores.social + selected.traits.social,
        observe: simulatedScores.observe + selected.traits.observe,
      };
      simulatedGrossLoss += selected.delta < 0 ? Math.abs(selected.delta) : 0;
      simulatedFalsePositives += selected.falsePositive ? 1 : 0;
      if (selected.mark && !simulatedMarks.includes(selected.mark) && simulatedMarks.length < 2) {
        simulatedMarks = [...simulatedMarks, selected.mark];
      }
      return {
        day: index + 1,
        sceneType: event.sceneType,
        title: event.title,
        choice: selected.label,
        delta: selected.delta,
        after: simulatedBalance,
        traits: selected.traits,
      };
    });

    setDeck(run.events.slice(0, 7));
    setGolden(run.golden);
    setEventIndex(4);
    setBalance(simulatedBalance);
    setScores(simulatedScores);
    setMarks(simulatedMarks);
    setSceneMarks(simulatedMarks);
    setOutcome(null);
    setHistory(simulatedHistory);
    setGrossLoss(simulatedGrossLoss);
    setFalsePositives(simulatedFalsePositives);
    setLockedPersona(null);
    setBoss(null);
    setBossLoading(false);
    setBossError(null);
    setBossFastPreview(false);
    setBossRetryReady(false);
    setBossOutcome(null);
    setBossResult(null);
    setCopied(false);
    setWechatStage(0);
    choiceLock.current = false;
    bossGenerationId.current += 1;
    bossGenerationSnapshot.current = null;
    bossGenerationPersona.current = null;
    setPhase("event");
    scrollHome();
  }

  function choose(choice: ResolvedChoice | BossChoice) {
    if (choiceLock.current || outcome || !currentScenario) return;
    choiceLock.current = true;

    const isBoss = phase === "boss";
    const appliedDelta = isBoss
      ? bossLossForOutcome((choice as BossChoice).bossOutcome, balance)
      : choice.delta;
    const nextBalance = Math.max(0, balance + appliedDelta);
    setBalance(nextBalance);

    if (isBoss) {
      const selected = choice as BossChoice;
      const nextOutcome: Outcome = {
        truthLabel: boss?.truthLabel ?? "真相揭晓 · 这是专属骗局",
        result: selected.result,
        tip: selected.tip,
        delta: appliedDelta,
        after: nextBalance,
        bossOutcome: selected.bossOutcome,
        ending: selected.ending,
      };
      setBossOutcome(selected.bossOutcome);
      setBossResult(nextOutcome);
      setOutcome(nextOutcome);
      return;
    }

    if (!currentEvent) {
      choiceLock.current = false;
      return;
    }

    const selected = choice as ResolvedChoice;
    const nextScores: AxisScores = {
      evidence: scores.evidence + selected.traits.evidence,
      social: scores.social + selected.traits.social,
      observe: scores.observe + selected.traits.observe,
    };
    const nextFalsePositives = falsePositives + (selected.falsePositive ? 1 : 0);
    const nextGrossLoss = grossLoss + (selected.delta < 0 ? Math.abs(selected.delta) : 0);
    let nextMarks = marks;

    if (selected.mark && !marks.includes(selected.mark) && marks.length < 2) {
      nextMarks = [...marks, selected.mark];
    }

    setScores(nextScores);
    setFalsePositives(nextFalsePositives);
    setGrossLoss(nextGrossLoss);
    setMarks(nextMarks);
    const nextHistoryItem: HistoryItem = {
      day: eventIndex + 1,
      sceneType: currentEvent.sceneType,
      title: currentEvent.title,
      choice: selected.label,
      delta: selected.delta,
      after: nextBalance,
      traits: selected.traits,
    };
    const nextHistory = [...history, nextHistoryItem];
    setHistory(nextHistory);

    if (nextBalance > 0 && eventIndex === 5) {
      const personaKey = personaKeyFromScores(nextScores, selected.traits);
      const snapshot: BossGenerationSnapshot = {
        scores: nextScores,
        marks: nextMarks,
        balance: nextBalance,
        grossLoss: nextGrossLoss,
        falsePositives: nextFalsePositives,
        history: nextHistory,
      };
      bossGenerationSnapshot.current = snapshot;
      bossGenerationPersona.current = personaKey;
      setBossRetryReady(true);
      setBossFastPreview(true);
      void generateAiBoss(personaKey, snapshot, true);
    }

    if (nextBalance <= 0 || eventIndex === 6) {
      setLockedPersona(personaKeyFromScores(nextScores, selected.traits));
    }

    if (nextBalance <= 0 && eventIndex === 6) {
      bossGenerationId.current += 1;
      bossGenerationSnapshot.current = null;
      bossGenerationPersona.current = null;
      setBossRetryReady(false);
      setBoss(null);
      setBossLoading(false);
      setBossError(null);
    }

    setOutcome({
      truthLabel: currentEvent.truthLabel,
      result: selected.result,
      tip: selected.tip,
      delta: selected.delta,
      after: nextBalance,
    });
  }

  async function generateAiBoss(
    personaKey?: PersonaKey,
    snapshot?: BossGenerationSnapshot,
    fastPreview = false,
  ) {
    const requestedPersona = personaKey ?? bossGenerationPersona.current;
    const run = snapshot ?? bossGenerationSnapshot.current;
    if (!requestedPersona || !run) {
      setBossError("终局准备尚未完成，请重新开始本局。");
      setBossLoading(false);
      setBossRetryReady(false);
      return;
    }

    bossGenerationPersona.current = requestedPersona;
    bossGenerationSnapshot.current = run;
    setBossRetryReady(true);
    const generationId = bossGenerationId.current + 1;
    bossGenerationId.current = generationId;
    setBoss(null);
    setBossError(null);
    setBossLoading(true);

    try {
      const response = await fetch("/api/boss", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personaKey: requestedPersona,
          scores: run.scores,
          marks: run.marks,
          balance: run.balance,
          grossLoss: run.grossLoss,
          falsePositives: run.falsePositives,
          fastPreview,
          history: run.history.map((item) => ({
            day: item.day,
            sceneType: item.sceneType,
            title: item.title,
            choice: item.choice,
            delta: item.delta,
          })),
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as BossApiResponse;

      if (!response.ok) {
        throw new Error(payload.error || "专属 Boss 生成失败，请稍后重试。");
      }
      if (!payload.boss || !Array.isArray(payload.boss.choices) || payload.boss.choices.length !== 3) {
        throw new Error("专属 Boss 数据不完整，请重试。");
      }
      if (bossGenerationId.current === generationId) {
        setBoss(payload.boss);
      }
    } catch (error) {
      if (bossGenerationId.current === generationId) {
        setBossError(error instanceof Error ? error.message : "专属 Boss 生成失败，请重试。");
      }
    } finally {
      if (bossGenerationId.current === generationId) {
        setBossLoading(false);
      }
    }
  }

  function skipToAiBoss() {
    try {
      const simulated = simulateRandomRunToBoss();
      setDeck(simulated.events);
      setGolden(simulated.golden);
      setEventIndex(6);
      setBalance(simulated.balance);
      setScores(simulated.scores);
      setMarks(simulated.marks);
      setSceneMarks(simulated.bossSnapshot.marks);
      setOutcome(null);
      setHistory(simulated.history);
      setGrossLoss(simulated.grossLoss);
      setFalsePositives(simulated.falsePositives);
      setLockedPersona(simulated.personaKey);
      setBoss(null);
      setBossOutcome(null);
      setBossResult(null);
      setBossError(null);
      setBossFastPreview(true);
      setBossRetryReady(true);
      setCopied(false);
      choiceLock.current = false;
      bossGenerationSnapshot.current = simulated.bossSnapshot;
      bossGenerationPersona.current = simulated.bossPersonaKey;
      setPhase("boss");
      void generateAiBoss(simulated.bossPersonaKey, simulated.bossSnapshot, true);
      scrollHome();
    } catch (error) {
      setBossRetryReady(false);
      setBossError(error instanceof Error ? error.message : "随机对局生成失败，请重试。");
      setPhase("boss");
      scrollHome();
    }
  }

  function continueRun() {
    if (!outcome) return;
    const bankrupt = outcome.after <= 0;
    setOutcome(null);
    choiceLock.current = false;

    if (phase === "boss" || bankrupt) {
      setPhase("result");
    } else if (eventIndex === 6) {
      setSceneMarks(bossGenerationSnapshot.current?.marks ?? []);
      setPhase("boss");
      setBossFastPreview(true);
      if (!boss && !bossLoading && bossGenerationPersona.current && bossGenerationSnapshot.current) {
        void generateAiBoss(undefined, undefined, true);
      } else if (!bossGenerationPersona.current || !bossGenerationSnapshot.current) {
        setBossRetryReady(false);
        setBossError("终局准备尚未完成，请重新开始本局。");
      }
    } else {
      if (
        eventIndex === 5
        && !boss
        && !bossLoading
        && bossGenerationPersona.current
        && bossGenerationSnapshot.current
      ) {
        void generateAiBoss(undefined, undefined, true);
      }
      setSceneMarks(marks);
      setEventIndex((index) => index + 1);
    }

    scrollHome();
  }

  async function copyResult() {
    if (!persona || !settlementPersona) return;
    const bossLine = reachedBoss ? "我撑到了第 8 天专属 Boss" : "我未能撑到第 8 天";
    const answerLine = `答对 ${correctAnswers}/${completedAnswers} 题`;
    const text = `我的反诈人格是「${settlementPersona.name}」：${settlementPersona.description}\n${answerLine}，最终余额 ${money(balance)}，${bossLine}。\n《${GAME_BRAND}》`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (phase === "intro") {
    return (
      <main className="game-shell intro-shell">
        <div className="paper-grain" aria-hidden="true" />
        <div className="intro-grid">
          <div className="poster-frame" aria-hidden="true">
            <Image src="/cover-main-v2.jpg" alt="" width={600} height={822} priority unoptimized />
            <span className="poster-tape poster-tape-one" />
            <span className="poster-tape poster-tape-two" />
          </div>

          <section className="intro-copy">
            <p className="eyebrow">8 日防骗生存肉鸽 · 反诈人格测试</p>
            <h1>
              {GAME_BRAND}
              <span>别扫，你也过不了第二关</span>
            </h1>
            <p className="lead">
              带着 <strong>10 万元</strong>穿过 7 个真假难辨事件。第 8 天，骗子会针对你暴露出的性格找上门。
            </p>

            <div className="warning-strip">
              <span>⚠</span>
              <p>事件真假与线索在选择前已经生成；余额只在发生真实资金流动时变化。</p>
            </div>

            <button className="primary-cta intro-start-button" type="button" onClick={startGame}>
              <span>领取 ¥100,000</span>
              开始闯关 →
            </button>

            <p className="tiny-note">真实套路，荒诞演出。仅供反诈学习与娱乐，不构成任何投资建议。</p>
          </section>
        </div>

        {DEV_SHORTCUTS_ENABLED && IOS_DEVICE_PRESET.homeApps.length > 0 && (
          <>
            {/* 调试用快捷跳转按钮暂时停用；保留代码，便于开发阶段按需恢复。 */}
            <div className="intro-shortcut-buttons" aria-label="封面快捷入口">
              <button
                className="intro-shortcut-button day-five-shortcut-button"
                type="button"
                onClick={skipToFifthQuestion}
                aria-label="直达第五题视频题"
                title="直达第五题视频题"
              >
                <span aria-hidden="true">↠</span>
                <small>DAY 5</small>
              </button>
              <button
                className="intro-shortcut-button boss-shortcut-button"
                type="button"
                onClick={skipToAiBoss}
                aria-label="随机跑完前七天，直达第八天专属 Boss"
                title="随机跑完前七天，直达第八天专属 Boss"
              >
                <span aria-hidden="true">»»</span>
                <small>DAY 8</small>
              </button>
            </div>
          </>
        )}
      </main>
    );
  }

  if (phase === "result" && persona && settlementPersona) {
    const lastDay = reachedBoss ? 8 : Math.max(1, history.length);
    const isPerfectResult = settlementPersona.category === "perfect";

    return (
      <main className="game-shell result-shell">
        <div className="paper-grain" aria-hidden="true" />
        <section className={`result-card ${isPerfectResult ? "perfect-result" : ""}`}>
          <header className="result-header">
            <p className="eyebrow">你的反诈人格鉴定书</p>
            <h1>{settlementPersona.name}</h1>
          </header>

          <div className="result-quote">{settlementPersona.description}</div>

          <div className="result-columns">
            <div className="report-block strength-block">
              <span>你的判断习惯</span>
              <p>{persona.strength}</p>
            </div>
            <div className="report-block blind-block">
              <span>需要注意</span>
              <p>{persona.blindSpot}</p>
            </div>
          </div>

          <section className="axis-report" aria-label="人格维度">
            <AxisRow left="凭感觉" right="看证据" value={axisWidth(scores.evidence)} />
            <AxisRow left="自己查" right="找人问" value={axisWidth(scores.social)} />
            <AxisRow left="立即切断" right="继续观察" value={axisWidth(scores.observe)} />
          </section>

          <section className="boss-verdict">
            <div className="boss-icon">☎</div>
            {bossResult ? (
              <div>
                <span>第 8 天 · 专属 Boss 判词</span>
                <h2>{bossResult.ending}</h2>
                <p>{bossResult.result}</p>
              </div>
            ) : (
              <div>
                <span>本局生存记录</span>
                <h2>未能撑到第 8 天</h2>
                <p>余额在第 {lastDay} 天归零，本局立即结束；人格仍依据已经完成的选择生成。</p>
              </div>
            )}
          </section>

          <div className="survival-stats">
            <div>
              <span>最终余额</span>
              <b>{money(balance)}</b>
            </div>
            <div>
              <span>走到第几天</span>
              <b>第 {lastDay} 天</b>
            </div>
            <div>
              <span>答题结果</span>
              <b>{correctAnswers}/{completedAnswers} 题</b>
            </div>
          </div>

          {mostDefiningChoices.length > 0 && (
            <section className="evidence-list">
              <h2>人格来自这些选择</h2>
              {mostDefiningChoices.map((item) => (
                <div key={`${item.day}-${item.title}`}>
                  <span>DAY {item.day}</span>
                  <p>
                    在「{item.title}」中，你选择了<strong>{item.choice}</strong>
                  </p>
                </div>
              ))}
            </section>
          )}

          <div className="result-actions">
            <button type="button" className="primary-cta compact" onClick={copyResult}>
              {copied ? "已复制人格报告 ✓" : "复制人格报告"}
            </button>
            <button type="button" className="secondary-button" onClick={startGame}>
              再来一局
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (phase === "boss" && !boss) {
    return (
      <main className="game-shell play-shell ai-boss-shell">
        <div className="paper-grain" aria-hidden="true" />
        <header className="game-header">
          <div>
            <p className="mini-brand">{GAME_BRAND}</p>
            <h1>{bossLoading ? "第 8 天 · Boss 准备中" : "第 8 天 · 专属 Boss 等待重试"}</h1>
          </div>
          <div className="day-progress" aria-label="当前第 8 天，共 8 天">
            {Array.from({ length: 8 }, (_, index) => (
              <span key={index} className={index === 7 ? "current" : "done"}>{index + 1}</span>
            ))}
          </div>
        </header>

        <section className="balance-panel" aria-live="polite">
          <div className="balance-heading">
            <span>带入终局的生存余额</span>
            <strong>{money(balance)}</strong>
          </div>
          <div className="health-track">
            <span style={{ width: `${Math.min(100, Math.max(0, (balance / INITIAL_BALANCE) * 100))}%` }} />
          </div>
        </section>

        <section className={`ai-boss-stage ${bossError ? "has-error" : ""}`} aria-live="assertive">
          <div className="ai-boss-radar" aria-hidden="true">
            <span>08</span>
          </div>
          {bossLoading ? (
            <>
              <p className="eyebrow">终局剧本{bossFastPreview ? "快速" : "正在"}拼装</p>
              <h2>你的盲区，正在成为它的剧本</h2>
              <p>系统正在准备只属于这一局的终局来电。</p>
              <div className="ai-boss-progress" aria-hidden="true"><span /></div>
            </>
          ) : (
            <>
              <p className="eyebrow">专属 BOSS 暂未接通</p>
              <h2>骗子的剧本卡在了线路上</h2>
              <p>{bossError ?? "专属 Boss 尚未生成，请重新尝试。"}</p>
              <button
                type="button"
                className="primary-cta compact"
                onClick={() => void generateAiBoss(undefined, undefined, bossFastPreview)}
                disabled={!bossRetryReady}
              >
                重新生成专属 Boss
              </button>
            </>
          )}
        </section>
      </main>
    );
  }

  if (!currentScenario) return null;

  const choices = currentScenario.choices;
  const isBoss = phase === "boss";
  const isVideoCallEvent = !isBoss && currentEvent?.sceneType === "video";
  const isSmsEvent = !isBoss && currentEvent?.sceneType === "sms";
  const isEmailEvent = !isBoss && currentEvent?.sceneType === "email";
  const isWechatEvent = !isBoss && currentEvent?.sceneType === "chat";
  const isVoiceCallEvent = !isBoss && currentEvent?.sceneType === "audio";
  const scene = sceneWithMarks(
    currentScenario.scene,
    sceneMarks,
    isBoss ? "boss" : (currentEvent?.truthKind ?? "boss"),
  );

  return (
    <main className="game-shell play-shell">
      <div className="paper-grain" aria-hidden="true" />
      <header className="game-header">
        <div>
          <p className="mini-brand">{GAME_BRAND}</p>
          <h1>{isBoss ? "第 8 天 · Boss 来电" : `第 ${day} 天 · 生存中`}</h1>
        </div>
        <div className="day-progress" aria-label={`当前第 ${day} 天，共 8 天`}>
          {Array.from({ length: 8 }, (_, index) => (
            <span
              key={index}
              className={`${index + 1 < day ? "done" : ""} ${index + 1 === day ? "current" : ""}`}
            >
              {index + 1}
            </span>
          ))}
        </div>
      </header>

      <section className="balance-panel" aria-live="polite">
        <div className="balance-heading">
          <span>生存余额 / HP</span>
          <strong>{money(balance)}</strong>
        </div>
        <div className="health-track">
          <span style={{ width: `${Math.min(100, Math.max(0, (balance / INITIAL_BALANCE) * 100))}%` }} />
        </div>
      </section>

      <div className="play-grid">
        <section className={`event-card ${isBoss ? "boss-card" : ""} ${isVideoCallEvent ? "video-call-event-card" : ""} ${isSmsEvent ? "sms-event-card" : ""} ${isEmailEvent ? "email-event-card" : ""} ${isWechatEvent ? "wechat-event-card" : ""} ${isVoiceCallEvent ? "voice-call-event-card" : ""} ${outcome ? "has-outcome" : ""}`}>
          {isBoss && (
            <div className="boss-alert">
              <b>专属 BOSS</b>
            </div>
          )}

          {isVideoCallEvent ? (
            !outcome && (
              <VideoCallScene
                event={currentEvent as ResolvedEvent}
                choices={choices}
                onChoose={choose}
              />
            )
          ) : isSmsEvent ? (
            !outcome && (
              <SmsMessageScene
                event={currentEvent as ResolvedEvent}
                choices={choices}
                onChoose={choose}
              />
            )
          ) : isEmailEvent ? (
            !outcome && (
              <EmailMessageScene
                event={currentEvent as ResolvedEvent}
                choices={choices}
                onChoose={choose}
              />
            )
          ) : isWechatEvent ? (
            !outcome && (
              <WechatChatScene
                event={currentEvent as ResolvedEvent}
                choices={choices}
                onChoose={choose}
                stage={wechatStage}
                onAdvanceStage={setWechatStage}
              />
            )
          ) : isVoiceCallEvent ? (
            !outcome && (
              <VoiceCallScene
                event={currentEvent as ResolvedEvent}
                choices={choices}
                onChoose={choose}
              />
            )
          ) : (
            <>
              <div className="caller-row">
                <span className="caller-avatar">{currentScenario.icon}</span>
                <div>
                  <small>{currentScenario.category}</small>
                  <p>{currentScenario.caller}</p>
                </div>
                <span className="incoming-badge">来电中</span>
              </div>

              <h2>{currentScenario.title}</h2>
              <p className="scene-copy">{scene}</p>

              <div className="choice-list" aria-label="请选择你的应对方式">
                {choices.map((choice, index) => (
                  <button
                    type="button"
                    className="choice-button"
                    key={choice.id}
                    onClick={() => choose(choice)}
                    disabled={Boolean(outcome)}
                    aria-label={`${choice.label}：${choice.hint}`}
                  >
                    <span className="choice-letter">{String.fromCharCode(65 + index)}</span>
                    <span className="choice-copy">
                      <b>{choice.label}</b>
                      <small>{choice.hint}</small>
                    </span>
                    <span className="choice-arrow">→</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {outcome && (
            <div className="outcome-panel" aria-live="polite">
              <div className="outcome-topline">
                <span>{outcome.truthLabel}</span>
                <strong className={outcome.delta >= 0 ? "money-up" : "money-down"}>
                  {signedMoney(outcome.delta)}
                </strong>
              </div>
              <p className="outcome-story">{outcome.result}</p>
              <p className="modifier-note">
                真实资金变化：{signedMoney(outcome.delta)}，当前余额 {money(outcome.after)}。
              </p>
              <div className="safety-tip">
                <span>反诈提示</span>
                <p>{outcome.tip}</p>
              </div>
              <button type="button" className="continue-button" onClick={continueRun}>
                {outcome.after <= 0
                  ? "查看我的反诈人格"
                  : isBoss
                    ? "查看我的反诈人格"
                    : eventIndex === 6
                      ? "接听专属 Boss"
                      : "进入下一天"} →
              </button>
            </div>
          )}
        </section>

      </div>
    </main>
  );
}

const VIDEO_CHOICE_ORDER = [
  "video-call-transfer",
  "video-call-refuse",
  "video-call-continue",
];

function IphoneFrame({
  children,
  className,
  time,
  battery,
  dark = false,
  label,
}: {
  children: ReactNode;
  className: string;
  time: string;
  battery: number;
  dark?: boolean;
  label: string;
}) {
  return (
    <div className={`iphone-device ${className} ${dark ? "iphone-dark" : ""}`} aria-label={label}>
      <span className="iphone-side-button iphone-mute" aria-hidden="true" />
      <span className="iphone-side-button iphone-volume-up" aria-hidden="true" />
      <span className="iphone-side-button iphone-volume-down" aria-hidden="true" />
      <span className="iphone-side-button iphone-power" aria-hidden="true" />
      <div className="iphone-screen">
        <div className="iphone-status-bar" aria-hidden="true">
          <b>{time}</b>
          <div className="iphone-status-icons">
            <span className="iphone-cellular"><i /><i /><i /><i /></span>
            <span className="iphone-wifi"><i /><i /><i /></span>
            <span className="iphone-battery"><b>{battery}</b></span>
          </div>
        </div>
        <span className="iphone-dynamic-island" aria-hidden="true"><i /></span>
        <div className="iphone-content">{children}</div>
        <span className="iphone-home-indicator" aria-hidden="true" />
      </div>
    </div>
  );
}

function VideoCallScene({
  event,
  choices,
  onChoose,
}: {
  event: ResolvedEvent;
  choices: Array<ResolvedChoice | BossChoice>;
  onChoose: (choice: ResolvedChoice | BossChoice) => void;
}) {
  const activeVideoScenario = event.videoScenario;
  const videoChoices = [...choices].sort(
    (left, right) => VIDEO_CHOICE_ORDER.indexOf(left.id) - VIDEO_CHOICE_ORDER.indexOf(right.id),
  );
  const [videoStage, setVideoStage] = useState<"question" | "ringing" | "playing" | "decision">("question");
  const incomingTimer = useRef<number | null>(null);
  const fallbackTimer = useRef<number | null>(null);
  const ringtoneRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoFinished = useRef(false);

  useEffect(() => {
    const ringtone = new Audio("/wechat-video-ringtone.mp3");
    ringtone.loop = true;
    ringtone.preload = "auto";
    ringtone.volume = 0.8;
    ringtoneRef.current = ringtone;
    videoFinished.current = false;
    incomingTimer.current = window.setTimeout(() => {
      setVideoStage((stage) => stage === "question" ? "ringing" : stage);
      void ringtone.play().catch(() => {
        // 浏览器可能在没有用户交互时阻止自动播放，来电界面仍可正常接听。
      });
    }, 1_000);

    return () => {
      videoFinished.current = true;
      if (incomingTimer.current !== null) window.clearTimeout(incomingTimer.current);
      if (fallbackTimer.current !== null) window.clearTimeout(fallbackTimer.current);
      ringtone.pause();
      ringtone.currentTime = 0;
      ringtoneRef.current = null;
      // eslint-disable-next-line react-hooks/exhaustive-deps -- On teardown, pause whichever video node is currently mounted.
      videoRef.current?.pause();
    };
  }, []);

  if (choices.length !== 3 || !activeVideoScenario) return null;

  function finishVideo() {
    if (videoFinished.current) return;
    videoFinished.current = true;
    if (fallbackTimer.current !== null) window.clearTimeout(fallbackTimer.current);
    videoRef.current?.pause();
    setVideoStage("decision");
  }

  function answerVideo() {
    if (videoStage !== "ringing") return;
    if (ringtoneRef.current) {
      ringtoneRef.current.pause();
      ringtoneRef.current.currentTime = 0;
    }
    setVideoStage("playing");
    videoFinished.current = false;
    fallbackTimer.current = window.setTimeout(
      finishVideo,
      (activeVideoScenario.durationSeconds + 5) * 1_000,
    );
  }

  if (videoStage === "question" || videoStage === "ringing") {
    const introEvent = event.introEvent ?? event;

    return (
      <div className={`video-question-stage ${videoStage === "ringing" ? "has-incoming-call" : ""}`}>
        <div className="caller-row">
          <span className="caller-avatar">{introEvent.icon}</span>
          <div>
            <small>{introEvent.category}</small>
            <p>{introEvent.caller}</p>
          </div>
          <span className="incoming-badge">待判断</span>
        </div>

        <h2>{introEvent.title}</h2>
        <p className="scene-copy">{introEvent.scene}</p>

        <div className="choice-list video-question-placeholder" aria-label="视频来电打断前的题目选项">
          {introEvent.choices.map((choice, index) => (
            <button
              type="button"
              className="choice-button"
              key={choice.id}
              disabled
              tabIndex={-1}
            >
              <span className="choice-letter">{String.fromCharCode(65 + index)}</span>
              <span className="choice-copy">
                <b>{choice.label}</b>
                <small>{choice.hint}</small>
              </span>
              <span className="choice-arrow">→</span>
            </button>
          ))}
        </div>

        {videoStage === "ringing" && (
          <div className="video-question-call-layer">
            <div className="wechat-video-banner" role="dialog" aria-label={`${activeVideoScenario.notificationName}邀请你进行微信视频通话`}>
              <span className="wechat-video-avatar" aria-hidden="true"><i /></span>
              <div className="wechat-video-caller">
                <strong>{activeVideoScenario.notificationName}</strong>
                <small>邀请你视频通话…</small>
              </div>
              <span className="wechat-video-decline" aria-hidden="true"><i /></span>
              <button type="button" className="wechat-video-answer" aria-label="接听微信视频通话" onClick={answerVideo}>
                <i aria-hidden="true" />
              </button>
              <span className="wechat-video-ignore" aria-hidden="true"><i />忽略</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`handheld-video-scene ${videoStage}`} aria-live="polite">
      <div className="handheld-video-player">
        <video
          ref={videoRef}
          className="handheld-video-media"
          src={activeVideoScenario.videoSrc}
          aria-label={`${activeVideoScenario.notificationName}发来的手持视频内容`}
          autoPlay
          playsInline
          preload="auto"
          onEnded={finishVideo}
          onError={finishVideo}
        />
        {videoStage === "decision" && (
          <div className="handheld-video-decision wechat-reveal" aria-label="请选择你的应对方式">
            <p>{activeVideoScenario.decisionPrompt}</p>
            <div className="choice-list">
              {videoChoices.map((choice, index) => (
                <button className="choice-button" type="button" key={choice.id} onClick={() => onChoose(choice)}>
                  <span className="choice-letter">{String.fromCharCode(65 + index)}</span>
                  <span className="choice-copy">
                    <b>{choice.label}</b>
                    <small>{choice.hint}</small>
                  </span>
                  <span className="choice-arrow">→</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SmsMessageScene({
  event,
  choices,
  onChoose,
}: {
  event: ResolvedEvent;
  choices: Array<ResolvedChoice | BossChoice>;
  onChoose: (choice: ResolvedChoice | BossChoice) => void;
}) {
  const backChoice = choices.find((choice) => choice.id === "sms-back");
  const linkChoice = choices.find((choice) => choice.id === "sms-link");
  const [smsStage, setSmsStage] = useState<"question" | "notification" | "detail">("question");

  useEffect(() => {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const notificationTimer = window.setTimeout(
      () => setSmsStage("notification"),
      reducedMotion ? 20 : 1_000,
    );

    return () => window.clearTimeout(notificationTimer);
  }, []);

  useEffect(() => {
    if (smsStage !== "notification") return;
    const detailTimer = window.setTimeout(
      () => setSmsStage("detail"),
      EMAIL_SMS_NOTIFICATION_AUTO_OPEN_MS,
    );
    return () => window.clearTimeout(detailTimer);
  }, [smsStage]);

  const smsScenario = event.smsScenario;
  if (!backChoice || !linkChoice || !smsScenario) return null;

  if (smsStage !== "detail") {
    const introEvent = event.introEvent ?? event;

    return (
      <div className={`video-question-stage sms-question-stage ${smsStage === "notification" ? "has-sms-notification" : ""}`} aria-live="polite">
        <div className="caller-row">
          <span className="caller-avatar">{introEvent.icon}</span>
          <div>
            <small>{introEvent.category}</small>
            <p>{introEvent.caller}</p>
          </div>
          <span className="incoming-badge">待判断</span>
        </div>

        <h2>{introEvent.title}</h2>
        <p className="scene-copy">{introEvent.scene}</p>

        <div className="choice-list video-question-placeholder" aria-label="短信提醒出现前的题目选项">
          {introEvent.choices.map((choice, index) => (
            <button
              type="button"
              className="choice-button"
              key={choice.id}
              disabled
              tabIndex={-1}
            >
              <span className="choice-letter">{String.fromCharCode(65 + index)}</span>
              <span className="choice-copy">
                <b>{choice.label}</b>
                <small>{choice.hint}</small>
              </span>
              <span className="choice-arrow">→</span>
            </button>
          ))}
        </div>

        {smsStage === "notification" && (
          <div className="email-question-notification-layer sms-question-notification-layer">
            <button
              type="button"
              className="email-notification sms-notification"
              onClick={() => setSmsStage("detail")}
              aria-label={`打开来自 ${smsScenario.sender} 的短信`}
            >
              <div className="email-notification-meta">
                <span className="email-app-icon sms-app-icon" aria-hidden="true">●</span>
                <b>信息</b>
                <small>现在</small>
              </div>
              <strong>{smsScenario.sender}</strong>
              <p>{smsScenario.message}</p>
              <span className="notification-open-hint">点击查看 · 5 秒后自动打开</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <IphoneFrame className="sms-phone" time="13:06" battery={38} label={`${smsScenario.sender}发来的短信`}>
      <div className="sms-conversation-head">
        <button
          type="button"
          className="sms-back-button"
          onClick={() => onChoose(backChoice)}
          aria-label="返回短信列表，不打开链接"
        >
          <span aria-hidden="true">‹</span>
          <b>34</b>
        </button>

        <div className="sms-sender">
          <span className="sms-avatar" aria-hidden="true"><i /></span>
          <strong>{smsScenario.sender}</strong>
          <small>信息 · 短信<br />今天 13:06</small>
        </div>
      </div>

      <div className="sms-thread">
        <div className="sms-bubble">
          <p>
            {smsScenario.message}
            <button
              type="button"
              className="sms-phishing-link"
              onClick={() => onChoose(linkChoice)}
              aria-label={`点击${smsScenario.sender}短信中的链接`}
            >
              {smsScenario.link}
            </button>
            {smsScenario.footer && <span className="sms-message-footer">{smsScenario.footer}</span>}
          </p>
        </div>
        <p className="sms-warning">若未预期会收到来自未知发件人的信息，其可能为垃圾信息。</p>
      </div>

      <div className="sms-composer" aria-hidden="true">
        <span>＋</span>
        <p>信息 · 短信</p>
        <b>◉</b>
      </div>
    </IphoneFrame>
  );
}

const EMAIL_SMS_NOTIFICATION_AUTO_OPEN_MS = 5_000;
const WECHAT_NOTIFICATION_AUTO_OPEN_MS = 5_000;
const WECHAT_FIRST_MESSAGE_DELAY_MS = 520;
const WECHAT_IMAGE_READING_DELAY_MS = 1_700;
const WECHAT_READING_DELAY_REDUCTION_MS = 500;

function shortenWechatDelay(delay: number) {
  return Math.max(20, delay - WECHAT_READING_DELAY_REDUCTION_MS);
}

function wechatReadingDelay(message?: { kind: string; text?: string }) {
  if (!message) return shortenWechatDelay(WECHAT_FIRST_MESSAGE_DELAY_MS);
  if (message.kind === "image") return shortenWechatDelay(WECHAT_IMAGE_READING_DELAY_MS);
  const characterCount = message.text?.replace(/\s/g, "").length ?? 0;
  const baseDelay = message.kind === "system" ? 800 : 650;
  const naturalDelay = Math.min(3_800, Math.max(1_000, baseDelay + characterCount * 65));
  return shortenWechatDelay(naturalDelay);
}

function StreamedChatText({
  text,
  active,
  instant,
  onComplete,
  startDelay = 260,
  pauseAfter = 620,
}: {
  text: string;
  active: boolean;
  instant: boolean;
  onComplete?: () => void;
  startDelay?: number;
  pauseAfter?: number;
}) {
  const [visibleLength, setVisibleLength] = useState(instant ? text.length : 0);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (instant) {
      const resetTimer = window.setTimeout(() => setVisibleLength(text.length), 0);
      return () => window.clearTimeout(resetTimer);
    }

    if (!active) {
      const resetTimer = window.setTimeout(() => setVisibleLength(0), 0);
      return () => window.clearTimeout(resetTimer);
    }

    let index = 0;
    let timer = 0;
    const typeNextCharacter = () => {
      index += 1;
      setVisibleLength(index);

      if (index >= text.length) {
        timer = window.setTimeout(() => onCompleteRef.current?.(), pauseAfter);
        return;
      }

      const character = text[index - 1];
      const punctuationPause = /[，。！？；：]/.test(character) ? 125 : 0;
      const naturalVariation = (index % 4) * 7;
      timer = window.setTimeout(typeNextCharacter, 48 + naturalVariation + punctuationPause);
    };

    timer = window.setTimeout(typeNextCharacter, startDelay);
    return () => window.clearTimeout(timer);
  }, [active, instant, pauseAfter, startDelay, text]);

  return (
    <span className="wechat-stream-text" aria-label={text}>
      <span aria-hidden="true">{text.slice(0, visibleLength)}</span>
      {active && !instant && <i className="wechat-stream-cursor" aria-hidden="true" />}
    </span>
  );
}

function EmailMessageScene({
  event,
  choices,
  onChoose,
}: {
  event: ResolvedEvent;
  choices: Array<ResolvedChoice | BossChoice>;
  onChoose: (choice: ResolvedChoice | BossChoice) => void;
}) {
  const backChoice = choices.find((choice) => choice.id === "email-back");
  const linkChoice = choices.find((choice) => choice.id === "email-link");
  const email = event.emailScenario;
  const [emailStage, setEmailStage] = useState<"question" | "notification" | "detail">("question");

  useEffect(() => {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const notificationTimer = window.setTimeout(
      () => setEmailStage("notification"),
      reducedMotion ? 20 : 2_000,
    );

    return () => window.clearTimeout(notificationTimer);
  }, []);

  useEffect(() => {
    if (emailStage !== "notification") return;
    const detailTimer = window.setTimeout(
      () => setEmailStage("detail"),
      EMAIL_SMS_NOTIFICATION_AUTO_OPEN_MS,
    );
    return () => window.clearTimeout(detailTimer);
  }, [emailStage]);

  if (!backChoice || !linkChoice || !email) return null;

  if (emailStage !== "detail") {
    const introEvent = event.introEvent ?? event;

    return (
      <div className={`video-question-stage email-question-stage ${emailStage === "notification" ? "has-email-notification" : ""}`} aria-live="polite">
        <div className="caller-row">
          <span className="caller-avatar">{introEvent.icon}</span>
          <div>
            <small>{introEvent.category}</small>
            <p>{introEvent.caller}</p>
          </div>
          <span className="incoming-badge">待判断</span>
        </div>

        <h2>{introEvent.title}</h2>
        <p className="scene-copy">{introEvent.scene}</p>

        <div className="choice-list video-question-placeholder" aria-label="邮件提醒出现前的题目选项">
          {introEvent.choices.map((choice, index) => (
            <button
              type="button"
              className="choice-button"
              key={choice.label}
              disabled
              tabIndex={-1}
            >
              <span className="choice-letter">{String.fromCharCode(65 + index)}</span>
              <span className="choice-copy">
                <b>{choice.label}</b>
                <small>{choice.hint}</small>
              </span>
              <span className="choice-arrow">→</span>
            </button>
          ))}
        </div>

        {emailStage === "notification" && (
          <div className="email-question-notification-layer">
            <button
              type="button"
              className="email-notification"
              onClick={() => setEmailStage("detail")}
              aria-label={`打开来自 ${email.senderName} 的邮件`}
            >
              <div className="email-notification-meta">
                <span className="email-app-icon" aria-hidden="true">✉</span>
                <b>邮件</b>
                <small>现在</small>
              </div>
              <strong>{email.senderName}</strong>
              <p>{email.preview}</p>
              <span className="notification-open-hint">点击查看 · 5 秒后自动打开</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <IphoneFrame className="email-phone" time={email.phoneTime} battery={email.battery} label={email.subject}>
      <div className="email-detail-view">
        <header className="email-detail-header">
          <button type="button" onClick={() => onChoose(backChoice)} aria-label="返回邮件列表，不使用邮件中的链接">
            ‹
          </button>
          <strong>详情</strong>
          <span aria-hidden="true">•••</span>
        </header>

        <div className="email-detail-scroll">
          <h2>{email.subject}</h2>
          <div className="email-sender-row">
            <span className="email-sender-avatar" aria-hidden="true"><i /></span>
            <div>
              <strong>{email.senderName}</strong>
              <small>{email.senderAddress}<br />收件人：{email.recipient}</small>
            </div>
            <time>{email.receivedAt}</time>
          </div>

          <div className="email-course-copy">
            {email.blocks.map((block, index) => {
              const key = `${block.type}-${index}`;
              if (block.type === "heading") return <h3 key={key}>{block.text}</h3>;
              if (block.type === "paragraph") return <p key={key}>{block.text}</p>;
              if (block.type === "fields") {
                return (
                  <div className="email-body-fields" key={key}>
                    {block.items.map((item) => (
                      <p key={item.label}><b>{item.label}：</b>{item.value}</p>
                    ))}
                  </div>
                );
              }
              if (block.type === "ordered-list") {
                return (
                  <ol className="email-body-list" key={key}>
                    {block.items.map((item) => <li key={item}>{item}</li>)}
                  </ol>
                );
              }
              if (block.type === "link") {
                return (
                  <div className="email-body-link" key={key}>
                    <h3>{block.label}</h3>
                    <button type="button" className="email-course-link" onClick={() => onChoose(linkChoice)}>
                      {block.url}
                    </button>
                  </div>
                );
              }
              return (
                <div className="email-body-signature" key={key}>
                  {block.lines.map((line) => <p key={line}>{line}</p>)}
                </div>
              );
            })}
          </div>
        </div>

        <footer className="email-toolbar" aria-hidden="true">
          <span><b>ϟ</b><small>智能总结</small></span>
          <span><b>□</b><small>回复</small></span>
          <span><b>▣</b><small>回复全部</small></span>
          <span><b>↗</b><small>转发</small></span>
          <span><b>⌘</b><small>分享</small></span>
        </footer>
      </div>
    </IphoneFrame>
  );
}

function WechatChatScene({
  event,
  choices,
  onChoose,
  stage,
  onAdvanceStage,
}: {
  event: ResolvedEvent;
  choices: Array<ResolvedChoice | BossChoice>;
  onChoose: (choice: ResolvedChoice | BossChoice) => void;
  stage: number;
  onAdvanceStage: (stage: number) => void;
}) {
  const threadRef = useRef<HTMLDivElement>(null);
  const [entryStage, setEntryStage] = useState<"question" | "notification" | "content">("question");
  const [selectedReply, setSelectedReply] = useState<string | null>(null);
  const [openingVisibleCount, setOpeningVisibleCount] = useState(0);
  const [openingReady, setOpeningReady] = useState(false);
  const [beforeVisibleCount, setBeforeVisibleCount] = useState(0);
  const [closingVisibleCount, setClosingVisibleCount] = useState(0);
  const scenario = event.wechatScenario;
  const openingMessages = useMemo(() => scenario?.openingMessages ?? [], [scenario]);
  const beforeMessages = useMemo(() => scenario?.followupBeforeEvidence ?? [], [scenario]);
  const closingMessages = useMemo(() => {
    if (!scenario) return [];
    const evidenceMessage = scenario.evidence
      ? {
          id: scenario.id + "-evidence",
          kind: "image" as const,
          senderId: scenario.evidence.senderId,
          imageSrc: scenario.evidence.imageSrc,
          imageAspect: scenario.evidence.imageAspect,
          alt: scenario.evidence.alt,
        }
      : null;
    return evidenceMessage
      ? [evidenceMessage, ...scenario.followupAfterEvidence]
      : scenario.followupAfterEvidence;
  }, [scenario]);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const notificationTimer = window.setTimeout(
      () => setEntryStage("notification"),
      reducedMotion ? 20 : 1_000,
    );
    return () => window.clearTimeout(notificationTimer);
  }, []);

  useEffect(() => {
    if (entryStage !== "notification") return;
    const contentTimer = window.setTimeout(
      () => setEntryStage("content"),
      WECHAT_NOTIFICATION_AUTO_OPEN_MS,
    );
    return () => window.clearTimeout(contentTimer);
  }, [entryStage]);

  useEffect(() => {
    if (entryStage !== "content") return;
    const thread = threadRef.current;
    if (!thread) return;
    const frame = window.requestAnimationFrame(() => {
      thread.scrollTo({ top: thread.scrollHeight, behavior: stage > 0 ? "smooth" : "auto" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [beforeVisibleCount, closingVisibleCount, entryStage, openingVisibleCount, selectedReply, stage]);

  useEffect(() => {
    if (entryStage !== "content" || stage !== 0 || openingReady) return;
    const previousMessage = openingMessages[openingVisibleCount - 1];
    if (openingVisibleCount < openingMessages.length) {
      const revealTimer = window.setTimeout(
        () => setOpeningVisibleCount((count) => Math.min(count + 1, openingMessages.length)),
        wechatReadingDelay(previousMessage),
      );
      return () => window.clearTimeout(revealTimer);
    }
    const readyTimer = window.setTimeout(
      () => setOpeningReady(true),
      wechatReadingDelay(previousMessage),
    );
    return () => window.clearTimeout(readyTimer);
  }, [entryStage, openingMessages, openingReady, openingVisibleCount, stage]);

  useEffect(() => {
    if (entryStage !== "content" || stage !== 2) return;
    if (beforeVisibleCount < beforeMessages.length) {
      const previousMessage = beforeMessages[beforeVisibleCount - 1];
      const revealTimer = window.setTimeout(
        () => setBeforeVisibleCount((count) => Math.min(count + 1, beforeMessages.length)),
        wechatReadingDelay(previousMessage),
      );
      return () => window.clearTimeout(revealTimer);
    }
    const advanceTimer = window.setTimeout(
      () => onAdvanceStage(3),
      wechatReadingDelay(beforeMessages[beforeMessages.length - 1]),
    );
    return () => window.clearTimeout(advanceTimer);
  }, [beforeMessages, beforeVisibleCount, entryStage, onAdvanceStage, stage]);

  useEffect(() => {
    if (entryStage !== "content" || stage !== 3) return;
    if (closingVisibleCount < closingMessages.length) {
      const previousMessage = closingMessages[closingVisibleCount - 1];
      const revealTimer = window.setTimeout(
        () => setClosingVisibleCount((count) => Math.min(count + 1, closingMessages.length)),
        wechatReadingDelay(previousMessage),
      );
      return () => window.clearTimeout(revealTimer);
    }
    const advanceTimer = window.setTimeout(
      () => onAdvanceStage(4),
      wechatReadingDelay(closingMessages[closingMessages.length - 1]),
    );
    return () => window.clearTimeout(advanceTimer);
  }, [closingMessages, closingVisibleCount, entryStage, onAdvanceStage, stage]);

  const expectedChoiceIds = ["wechat-refuse", "wechat-small-transfer", "wechat-transfer"];
  if (!scenario || choices.length !== 3 || !expectedChoiceIds.every((id) => choices.some((choice) => choice.id === id))) return null;
  const activeScenario = scenario;

  function renderScenarioMessages(messages: typeof activeScenario.openingMessages) {
    return messages.map((message) => {
      if (message.kind === "system") {
        return <div className="wechat-system wechat-reveal" key={message.id}>{message.text}</div>;
      }

      if (message.kind === "outgoing") {
        return (
          <div className="wechat-message outgoing wechat-reveal" key={message.id}>
            <div className="wechat-bubble"><span>{message.text}</span></div>
            <span className="wechat-my-avatar" aria-hidden="true">
              <Image src="/wechat-user-avatar-v1.png" alt="" width={1254} height={1254} unoptimized />
            </span>
          </div>
        );
      }

      const participantIndex = activeScenario.participants.findIndex((participant) => participant.id === message.senderId);
      const participant = activeScenario.participants[participantIndex];
      if (!participant) return null;

      if (message.kind === "image" && message.imageSrc && message.alt) {
        return (
          <div className="wechat-message incoming wechat-reveal" key={message.id}>
            <span
              className={`wechat-contact-avatar wechat-scenario-avatar ${participantIndex === 0 ? "primary" : "secondary"}`}
              aria-hidden="true"
            >
              {participant.avatarLabel}
            </span>
            <div className="wechat-message-stack">
              <span className="wechat-message-sender">{participant.name}</span>
              <div className={`wechat-id-photo ${message.imageAspect === "portrait" ? "portrait" : ""}`}>
                <Image src={message.imageSrc} alt={message.alt} width={1448} height={1086} unoptimized />
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="wechat-message incoming wechat-reveal" key={message.id}>
          <span
            className={`wechat-contact-avatar wechat-scenario-avatar ${participantIndex === 0 ? "primary" : "secondary"}`}
            aria-hidden="true"
          >
            {participant.avatarLabel}
          </span>
          <div className="wechat-message-stack">
            <span className="wechat-message-sender">{participant.name}</span>
            <div className="wechat-bubble"><span>{message.text}</span></div>
          </div>
        </div>
      );
    });
  }

  function chooseSkepticalReply(reply: string) {
    if (entryStage !== "content" || stage !== 0 || selectedReply) return;
    setSelectedReply(reply);
    onAdvanceStage(1);
  }

  if (entryStage !== "content") {
    const introEvent = event.introEvent ?? event;

    return (
      <div className={`video-question-stage wechat-question-stage ${entryStage === "notification" ? "has-wechat-notification" : ""}`} aria-live="polite">
        <div className="caller-row">
          <span className="caller-avatar">{introEvent.icon}</span>
          <div>
            <small>{introEvent.category}</small>
            <p>{introEvent.caller}</p>
          </div>
          <span className="incoming-badge">待判断</span>
        </div>

        <h2>{introEvent.title}</h2>
        <p className="scene-copy">{introEvent.scene}</p>

        <div className="choice-list video-question-placeholder" aria-label="微信消息出现前的题目选项">
          {introEvent.choices.map((choice, index) => (
            <button
              type="button"
              className="choice-button"
              key={choice.id}
              disabled
              tabIndex={-1}
            >
              <span className="choice-letter">{String.fromCharCode(65 + index)}</span>
              <span className="choice-copy">
                <b>{choice.label}</b>
                <small>{choice.hint}</small>
              </span>
              <span className="choice-arrow">→</span>
            </button>
          ))}
        </div>

        {entryStage === "notification" && (
          <div className="email-question-notification-layer wechat-question-notification-layer">
            <button
              type="button"
              className="email-notification wechat-message-notification"
              onClick={() => setEntryStage("content")}
              aria-label={`打开${scenario.notificationSender}发来的微信消息`}
            >
              <div className="email-notification-meta">
                <span className="email-app-icon wechat-notification-icon" aria-hidden="true">●●</span>
                <b>微信</b>
                <small>现在</small>
              </div>
              <strong>{scenario.notificationSender}</strong>
              <p>{scenario.notificationPreview}</p>
              <span className="notification-open-hint">点击查看 · 5 秒后自动打开</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <IphoneFrame className="wechat-window" time={scenario.time} battery={scenario.battery} label={scenario.conversationLabel}>
      <header className="wechat-header">
        <span className="wechat-back-icon" aria-hidden="true"><i /></span>
        <div>
          <strong>{scenario.headerName}</strong>
        </div>
        <span className="wechat-more-icon" aria-hidden="true"><i /><i /><i /></span>
      </header>

      <div className="wechat-thread" role="log" aria-live="polite" aria-label="微信聊天消息" ref={threadRef}>
        <p className="wechat-time">{scenario.time}</p>
        {renderScenarioMessages(
          openingMessages.slice(0, stage >= 4 ? openingMessages.length : openingVisibleCount),
        )}

        {stage >= 1 && selectedReply && (
          <div className="wechat-message outgoing wechat-reveal">
            <div className="wechat-bubble">
              <StreamedChatText
                text={selectedReply}
                active={stage === 1}
                instant={stage > 1}
                onComplete={() => onAdvanceStage(2)}
                startDelay={420}
                pauseAfter={720}
              />
            </div>
            <span className="wechat-my-avatar" aria-hidden="true">
              <Image src="/wechat-user-avatar-v1.png" alt="" width={1254} height={1254} unoptimized />
            </span>
          </div>
        )}

        {stage >= 2 && renderScenarioMessages(
          beforeMessages.slice(0, stage >= 3 ? beforeMessages.length : beforeVisibleCount),
        )}

        {stage >= 3 && renderScenarioMessages(
          closingMessages.slice(0, stage >= 4 ? closingMessages.length : closingVisibleCount),
        )}
      </div>

      {stage === 0 && openingReady && (
        <div className="wechat-reply-gate" aria-label="请选择一句回复以继续对话">
          <p>{scenario.replyPrompt}</p>
          <div>
            {scenario.replyOptions.map((reply, index) => (
              <button
                type="button"
                key={reply.id}
                onClick={() => chooseSkepticalReply(reply.text)}
              >
                <span>{String.fromCharCode(65 + index)}</span>
                <b>{reply.text}</b>
              </button>
            ))}
          </div>
        </div>
      )}

      {stage >= 4 && (
        <div className="wechat-decision wechat-reveal" aria-label="请选择一种处理方式">
          <div className="wechat-transfer-summary">
            <span>{scenario.decisionWaitingText}</span>
            <strong>选择处理方式</strong>
          </div>
          <div className="wechat-decision-options">
            {choices.map((choice, index) => (
              <button
                type="button"
                className={`wechat-decision-option ${choice.id === "wechat-refuse" ? "wechat-refuse" : choice.id === "wechat-transfer" ? "wechat-transfer" : "wechat-small-transfer"}`}
                key={choice.id}
                onClick={() => onChoose(choice)}
                aria-label={`${choice.label}：${choice.hint}`}
              >
                <span className="wechat-choice-letter">{String.fromCharCode(65 + index)}</span>
                <span>
                  <b>{choice.label}</b>
                  <small>{choice.hint}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="wechat-composer" aria-hidden="true">
        <span className="wechat-voice-icon"><i /></span>
        <p><span className="wechat-input-mic-v2"><i /></span></p>
        <span className="wechat-face-icon"><i /><i /><b /></span>
        <span className="wechat-plus-icon"><i /><b /></span>
      </div>
    </IphoneFrame>
  );
}

const VOICE_CHOICE_ORDER = [
  "voice-call-cooperate",
  "voice-call-delay",
  "voice-call-isolate",
  "voice-call-official",
];

const IOS_HOME_APPS = [
  { id: "calendar", label: "日历", glyph: "15" },
  { id: "photos", label: "照片", glyph: "✿" },
  { id: "camera", label: "相机", glyph: "●" },
  { id: "clock", label: "时钟", glyph: "◷" },
  { id: "weather", label: "天气", glyph: "☀" },
  { id: "maps", label: "地图", glyph: "➤" },
  { id: "notes", label: "备忘录", glyph: "≡" },
  { id: "appstore", label: "App Store", glyph: "A" },
  { id: "facetime", label: "FaceTime", glyph: "▣" },
  { id: "mail", label: "邮件", glyph: "✉" },
  { id: "reminders", label: "提醒事项", glyph: "•••" },
  { id: "health", label: "健康", glyph: "♥" },
  { id: "settings", label: "设置", glyph: "⚙" },
  { id: "wechat", label: "微信", glyph: "●●" },
  { id: "douyin", label: "抖音", glyph: "♪" },
  { id: "wallet", label: "钱包", glyph: "▰" },
  { id: "files", label: "文件", glyph: "▰" },
  { id: "home", label: "家庭", glyph: "⌂" },
  { id: "stocks", label: "股市", glyph: "╱" },
  { id: "translate", label: "翻译", glyph: "文A" },
] as const;

const IOS_DOCK_APPS = [
  { id: "phone", label: "电话", glyph: "" },
  { id: "safari", label: "Safari", glyph: "◢" },
  { id: "messages", label: "信息", glyph: "●" },
  { id: "music", label: "音乐", glyph: "♫" },
] as const;

const IOS_DEVICE_PRESET = {
  homeApps: IOS_HOME_APPS,
  dockApps: IOS_DOCK_APPS,
} as const;

function VoiceCallScene({
  event,
  choices,
  onChoose,
}: {
  event: ResolvedEvent;
  choices: Array<ResolvedChoice | BossChoice>;
  onChoose: (choice: ResolvedChoice | BossChoice) => void;
}) {
  const voiceScenario = event.voiceScenario;
  const audioChoices = choices
    .filter((choice) => choice.id.startsWith("voice-call-"))
    .sort((left, right) => VOICE_CHOICE_ORDER.indexOf(left.id) - VOICE_CHOICE_ORDER.indexOf(right.id));
  const [callStage, setCallStage] = useState<
    "question" | "ringing" | "playing" | "decision"
  >("question");
  const [activeTurn, setActiveTurn] = useState(-1);
  const [activeTurnCharacterCount, setActiveTurnCharacterCount] = useState(0);
  const [visibleTurnCount, setVisibleTurnCount] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const sequenceId = useRef(0);
  const dialogueAudioRef = useRef<HTMLAudioElement>(null);
  const dialogueSyncFrame = useRef<number | null>(null);
  const choiceLocked = useRef(false);
  const dialogueLogRef = useRef<HTMLDivElement>(null);
  const voiceFinished = useRef(false);
  const playingTurnIndex = useRef(0);
  const incomingTimer = useRef<number | null>(null);
  const phoneRingtoneRef = useRef<HTMLAudioElement | null>(null);

  function stopPhoneRingtone() {
    const ringtone = phoneRingtoneRef.current;
    if (!ringtone) return;
    ringtone.pause();
    ringtone.currentTime = 0;
  }

  useEffect(() => {
    const ringtone = new Audio("/phone-ringtone.mp3");
    ringtone.loop = true;
    ringtone.preload = "auto";
    ringtone.volume = 0.85;
    phoneRingtoneRef.current = ringtone;

    incomingTimer.current = window.setTimeout(() => {
      setCallStage((stage) => stage === "question" ? "ringing" : stage);
      void ringtone.play().catch(() => {
        // Some browsers require another user gesture before allowing sound.
      });
    }, 1_000);

    return () => {
      if (incomingTimer.current !== null) window.clearTimeout(incomingTimer.current);
      stopPhoneRingtone();
      phoneRingtoneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const log = dialogueLogRef.current;
    if (!log) return;
    log.scrollTo({ top: log.scrollHeight, behavior: "smooth" });
  }, [activeTurnCharacterCount, visibleTurnCount]);

  useEffect(() => {
    return () => {
      sequenceId.current += 1;
      voiceFinished.current = true;
      stopDialogueSync();
      // eslint-disable-next-line react-hooks/exhaustive-deps -- On teardown, pause whichever audio node is currently mounted.
      dialogueAudioRef.current?.pause();
    };
  }, []);

  if (!voiceScenario || audioChoices.length === 0 || voiceScenario.dialogue.length === 0) return null;
  const activeVoiceScenario = voiceScenario;
  const voiceDialogue = activeVoiceScenario.dialogue;
  const usesSplitAudio = voiceDialogue.every((turn) => Boolean(turn.audioSrc));
  const initialAudioSrc = voiceDialogue[0].audioSrc ?? activeVoiceScenario.audioSrc;
  if (!initialAudioSrc) return null;
  const voiceAudioStart = voiceDialogue[0].start;

  function stopDialogueAudio(reset = true) {
    const audio = dialogueAudioRef.current;
    if (!audio) return;
    audio.pause();
    if (!reset) return;
    try {
      audio.currentTime = voiceAudioStart;
    } catch {
      // The browser will seek once the preloaded metadata becomes available.
    }
  }

  function stopDialogueSync() {
    if (dialogueSyncFrame.current === null) return;
    window.cancelAnimationFrame(dialogueSyncFrame.current);
    dialogueSyncFrame.current = null;
  }

  function finishVoice(sequence: number) {
    if (voiceFinished.current || sequence !== sequenceId.current) return;
    voiceFinished.current = true;
    stopDialogueAudio(false);
    setActiveTurn(-1);
    setActiveTurnCharacterCount(voiceDialogue.at(-1)?.text.length ?? 0);
    setVisibleTurnCount(voiceDialogue.length);
    setAudioError(null);
    setCallStage("decision");
  }

  function syncDialogueWithRecording() {
    const audio = dialogueAudioRef.current;
    if (!audio || voiceFinished.current) return;

    if (usesSplitAudio) {
      const turnIndex = playingTurnIndex.current;
      const activeWindow = voiceDialogue[turnIndex];
      if (!activeWindow) return;
      const progress = Math.min(
        1,
        Math.max(0, (audio.currentTime - activeWindow.start) / (activeWindow.end - activeWindow.start)),
      );
      setActiveTurn(turnIndex);
      setActiveTurnCharacterCount(Math.min(
        activeWindow.text.length,
        Math.max(1, Math.ceil(activeWindow.text.length * progress)),
      ));
      setVisibleTurnCount(turnIndex + 1);
      return;
    }

    let turnIndex = 0;
    for (let index = 0; index < voiceDialogue.length; index += 1) {
      if (audio.currentTime >= voiceDialogue[index].start) turnIndex = index;
    }
    const activeWindow = voiceDialogue[turnIndex];
    const activeText = voiceDialogue[turnIndex]?.text ?? "";
    const progress = Math.min(
      1,
      Math.max(0, (audio.currentTime - activeWindow.start) / (activeWindow.end - activeWindow.start)),
    );
    const characterCount = Math.min(
      activeText.length,
      Math.max(1, Math.ceil(activeText.length * progress)),
    );
    setActiveTurn(turnIndex);
    setActiveTurnCharacterCount(characterCount);
    setVisibleTurnCount(turnIndex + 1);
  }

  function startDialogueSync() {
    stopDialogueSync();
    const updateFromAudioClock = () => {
      const audio = dialogueAudioRef.current;
      if (!audio || audio.paused || audio.ended || voiceFinished.current) {
        dialogueSyncFrame.current = null;
        return;
      }
      syncDialogueWithRecording();
      dialogueSyncFrame.current = window.requestAnimationFrame(updateFromAudioClock);
    };
    syncDialogueWithRecording();
    dialogueSyncFrame.current = window.requestAnimationFrame(updateFromAudioClock);
  }

  function failDialogueAudio(sequence: number, message: string) {
    if (voiceFinished.current || sequence !== sequenceId.current) return;
    stopDialogueAudio(false);
    setActiveTurn(-1);
    setAudioError(message);
  }

  function playSplitDialogueTurn(turnIndex: number, sequence: number) {
    const audio = dialogueAudioRef.current;
    const turn = voiceDialogue[turnIndex];
    if (!audio || !turn?.audioSrc) {
      failDialogueAudio(sequence, "通话的音频片段未能正常载入，请重新播放。");
      return;
    }

    playingTurnIndex.current = turnIndex;
    setCallStage("playing");
    setActiveTurn(turnIndex);
    setActiveTurnCharacterCount(1);
    setVisibleTurnCount(turnIndex + 1);
    audio.src = turn.audioSrc;
    audio.load();
    audio.volume = 1;
    audio.playbackRate = 1;
    try {
      audio.currentTime = turn.start;
    } catch {
      // 元数据载入后，浏览器会从片段开头播放。
    }
    void audio.play().catch(() => {
      failDialogueAudio(sequence, "浏览器阻止了通话音频播放，请点击下方按钮重新播放。");
    });
  }

  function handleDialogueAudioEnded() {
    const sequence = sequenceId.current;
    if (!usesSplitAudio) {
      finishVoice(sequence);
      return;
    }

    const finishedTurnIndex = playingTurnIndex.current;
    const finishedTurn = voiceDialogue[finishedTurnIndex];
    setActiveTurnCharacterCount(finishedTurn?.text.length ?? 0);
    setVisibleTurnCount(finishedTurnIndex + 1);

    const nextTurnIndex = finishedTurnIndex + 1;
    if (nextTurnIndex < voiceDialogue.length) {
      playSplitDialogueTurn(nextTurnIndex, sequence);
      return;
    }

    finishVoice(sequence);
  }

  function handleDialogueAudioError() {
    if (callStage !== "playing") return;
    failDialogueAudio(sequenceId.current, "通话音频未能正常播放，请点击下方按钮重新播放。");
  }

  function startDialogue() {
    const sequence = sequenceId.current + 1;
    sequenceId.current = sequence;
    stopPhoneRingtone();
    stopDialogueAudio();
    setCallStage("playing");
    setActiveTurn(0);
    setActiveTurnCharacterCount(1);
    setVisibleTurnCount(1);
    setAudioError(null);
    choiceLocked.current = false;
    voiceFinished.current = false;
    playingTurnIndex.current = 0;

    const audio = dialogueAudioRef.current;
    if (!audio) {
      failDialogueAudio(sequence, "通话音频尚未载入，请点击下方按钮重新播放。");
      return;
    }

    if (usesSplitAudio) {
      playSplitDialogueTurn(0, sequence);
      return;
    }

    audio.volume = 1;
    audio.playbackRate = 1;
    try {
      audio.currentTime = voiceAudioStart;
    } catch {
      // Preloading normally makes this seek immediate; playback remains usable if it does not.
    }
    void audio.play().catch(() => {
      failDialogueAudio(sequence, "浏览器阻止了通话音频播放，请点击下方按钮重新播放。");
    });
  }

  function answerCall() {
    if (callStage !== "ringing") return;
    startDialogue();
  }

  function chooseVoiceReply(choice: ResolvedChoice | BossChoice) {
    if (callStage !== "decision" || choiceLocked.current) return;
    choiceLocked.current = true;
    onChoose(choice);
  }

  const activeRole = !audioError && activeTurn >= 0
    ? voiceDialogue[activeTurn]?.role
    : undefined;
  const roleBoardState = audioError
    ? "dialogue-error"
    : activeRole
      ? `active-${activeRole}`
      : "dialogue-finished";
  const introEvent = event.introEvent ?? event;

  return (
    <>
      <audio
        ref={dialogueAudioRef}
        preload="auto"
        onPlay={startDialogueSync}
        onPause={stopDialogueSync}
        onTimeUpdate={syncDialogueWithRecording}
        onEnded={handleDialogueAudioEnded}
        onError={handleDialogueAudioError}
        src={initialAudioSrc}
        hidden
      />

      {callStage === "question" || callStage === "ringing" ? (
        <div className={`video-question-stage voice-question-stage ${callStage === "ringing" ? "has-voice-call" : ""}`} aria-live="polite">
          <div className="caller-row">
            <span className="caller-avatar">{introEvent.icon}</span>
            <div>
              <small>{introEvent.category}</small>
              <p>{introEvent.caller}</p>
            </div>
            <span className="incoming-badge">待判断</span>
          </div>

          <h2>{introEvent.title}</h2>
          <p className="scene-copy">{introEvent.scene}</p>

          <div className="choice-list video-question-placeholder" aria-label="电话来电出现前的题目选项">
            {introEvent.choices.map((choice, index) => (
              <button
                type="button"
                className="choice-button"
                key={choice.id}
                disabled
                tabIndex={-1}
              >
                <span className="choice-letter">{String.fromCharCode(65 + index)}</span>
                <span className="choice-copy">
                  <b>{choice.label}</b>
                  <small>{choice.hint}</small>
                </span>
                <span className="choice-arrow">→</span>
              </button>
            ))}
          </div>

          {callStage === "ringing" && (
            <div className="voice-question-call-layer">
              <div className="voice-call-banner" role="dialog" aria-label={`${activeVoiceScenario.region}号码来电`}>
            <span className="voice-caller-avatar" aria-hidden="true"><i /></span>
            <div className="voice-call-copy">
              <div className="voice-call-origin">
                <span className="voice-sim-badge">主号</span>
                <small>{activeVoiceScenario.region}</small>
              </div>
              <strong>{activeVoiceScenario.phoneNumber}</strong>
            </div>
            <span className="voice-decline-preview" aria-hidden="true"><i /></span>
            <button type="button" className="voice-answer-button" aria-label="接听来电" onClick={answerCall}>
              <span aria-hidden="true"><i /></span>
            </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <IphoneFrame
          className="voice-call-phone is-live"
          time={activeVoiceScenario.phoneTime}
          battery={activeVoiceScenario.battery}
          dark
          label={`${activeVoiceScenario.region}号码通话中`}
        >
          <div className="voice-active-call" aria-live="polite">
          <div className={`voice-role-board ${roleBoardState}`}>
            <div className={`voice-role-person scammer ${activeRole === "scammer" ? "active" : ""}`}>
              <span aria-hidden="true">陌</span>
              <small>对方</small>
            </div>
            <div className="voice-role-connection">
              <i aria-hidden="true" />
              <b>{audioError ? "连接中断" : "通话中"}</b>
            </div>
            <div className={`voice-role-person user ${activeRole === "user" ? "active" : ""}`}>
              <span aria-hidden="true">我</span>
              <small>我</small>
            </div>
          </div>
          <h2>{activeVoiceScenario.phoneNumber}</h2>
          <p className="voice-location">{activeVoiceScenario.country ?? "中国"} · {activeVoiceScenario.region}</p>

          <div className={`voice-waveform ${callStage === "decision" || audioError ? "stopped" : ""} ${activeRole ? `speaker-${activeRole}` : ""}`} aria-hidden="true">
            {Array.from({ length: 18 }, (_, index) => <i key={index} />)}
          </div>

          <div className="voice-dialogue-log" aria-label="通话字幕" ref={dialogueLogRef}>
            {voiceDialogue.slice(0, visibleTurnCount).map((turn, index) => (
              <div
                className={`voice-dialogue-turn ${turn.role} ${index === activeTurn ? "active" : ""}`}
                key={`${turn.role}-${index}`}
              >
                <span>{turn.role === "scammer" ? "对方" : "我"}</span>
                <p aria-label={turn.text}>
                  <span aria-hidden="true">
                    {index === activeTurn && callStage === "playing"
                      ? turn.text.slice(0, activeTurnCharacterCount)
                      : turn.text}
                  </span>
                </p>
              </div>
            ))}
          </div>

          {callStage === "decision" ? (
            <div className="voice-decision wechat-reveal" aria-label="选择你的回答">
              <div>
                {audioChoices.map((choice, index) => (
                  <button
                    type="button"
                    className="voice-option"
                    key={choice.id}
                    onClick={() => chooseVoiceReply(choice)}
                  >
                    <span>{String.fromCharCode(65 + index)}</span>
                    <b>{choice.label}</b>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            audioError ? (
              <button type="button" className="voice-retry-button" onClick={startDialogue}>
                <span>重新播放</span>
                <small>{audioError}</small>
              </button>
            ) : (
              <p className="voice-listening-note">通话进行中…</p>
            )
          )}
        </div>
        </IphoneFrame>
      )}
    </>
  );
}

function AxisRow({ left, right, value }: { left: string; right: string; value: string }) {
  return (
    <div className="axis-row">
      <div>
        <span>{left}</span>
        <span>{right}</span>
      </div>
      <div className="axis-track">
        <i />
        <b style={{ left: value }} />
      </div>
    </div>
  );
}
