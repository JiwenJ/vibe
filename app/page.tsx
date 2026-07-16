"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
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
};

const INITIAL_BALANCE = 100_000;
const INITIAL_SCORES: AxisScores = { evidence: 0, social: 0, observe: 0 };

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
    }

    if (survived && history.length === 7 && balance > 0) {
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
  const [bossOutcome, setBossOutcome] = useState<BossOutcome | null>(null);
  const [bossResult, setBossResult] = useState<Outcome | null>(null);
  const [copied, setCopied] = useState(false);
  const [wechatStage, setWechatStage] = useState(0);
  const choiceLock = useRef(false);
  const bossGenerationId = useRef(0);

  const currentEvent = deck[eventIndex];
  const persona = lockedPersona ? PERSONAS[lockedPersona] : null;
  const currentScenario = phase === "boss" ? boss : currentEvent;
  const day = phase === "boss" || phase === "result" ? 8 : eventIndex + 1;
  const reachedBoss = Boolean(boss);
  const perfect = Boolean(
    golden &&
      reachedBoss &&
      bossOutcome === "counter" &&
      grossLoss === 0 &&
      falsePositives === 0,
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
      setWechatStage(4);
      return;
    }

    setWechatStage(0);
  }, [currentEvent?.id, eventIndex, outcome, phase]);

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
    setBossOutcome(null);
    setBossResult(null);
    setCopied(false);
    setWechatStage(0);
    choiceLock.current = false;
    bossGenerationId.current += 1;
    setPhase("event");
    scrollHome();
  }

  function choose(choice: ResolvedChoice | BossChoice) {
    if (choiceLock.current || outcome || !currentScenario) return;
    choiceLock.current = true;

    const isBoss = phase === "boss";
    const nextBalance = Math.max(0, balance + choice.delta);
    setBalance(nextBalance);

    if (isBoss) {
      const selected = choice as BossChoice;
      const nextOutcome: Outcome = {
        truthLabel: boss?.truthLabel ?? "真相揭晓 · 这是专属骗局",
        result: selected.result,
        tip: selected.tip,
        delta: selected.delta,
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

    if (nextBalance <= 0 || eventIndex === 6) {
      const personaKey = personaKeyFromScores(nextScores, selected.traits);
      setLockedPersona(personaKey);

      if (nextBalance > 0 && eventIndex === 6) {
        setBossFastPreview(true);
        void generateAiBoss(
          personaKey,
          {
            scores: nextScores,
            marks: nextMarks,
            balance: nextBalance,
            grossLoss: nextGrossLoss,
            falsePositives: nextFalsePositives,
            history: nextHistory,
          },
          true,
        );
      }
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
    personaKey: PersonaKey,
    snapshot?: BossGenerationSnapshot,
    fastPreview = false,
  ) {
    const generationId = bossGenerationId.current + 1;
    bossGenerationId.current = generationId;
    setBoss(null);
    setBossError(null);
    setBossLoading(true);

    const run = snapshot ?? {
      scores,
      marks,
      balance,
      grossLoss,
      falsePositives,
      history,
    };

    try {
      const response = await fetch("/api/boss", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personaKey,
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
      setSceneMarks(simulated.marks);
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
      setCopied(false);
      choiceLock.current = false;
      setPhase("boss");
      void generateAiBoss(simulated.personaKey, simulated, true);
      scrollHome();
    } catch (error) {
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
      setSceneMarks(marks);
      setPhase("boss");
      setBossFastPreview(true);
      if (lockedPersona && !boss && !bossLoading) {
        void generateAiBoss(lockedPersona, undefined, true);
      } else if (!lockedPersona) {
        setBossError("人格数据尚未完成，请重新开始本局。");
      }
    } else {
      setSceneMarks(marks);
      setEventIndex((index) => index + 1);
    }

    scrollHome();
  }

  async function copyResult() {
    if (!persona) return;
    const bossLine = reachedBoss ? "我撑到了第 8 天专属 Boss" : "我未能撑到第 8 天";
    const perfectLine = perfect ? "，并解锁了隐藏的「零损完美人格」" : "";
    const text = `我的反诈人格是「${persona.name}」：${persona.quote}\n最终余额 ${money(balance)}，${bossLine}${perfectLine}。\n《完蛋！我被骗子包围了！》`;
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
            <Image src="/cover_8_days.png" alt="" width={1086} height={1448} priority unoptimized />
            <span className="poster-tape poster-tape-one" />
            <span className="poster-tape poster-tape-two" />
          </div>

          <section className="intro-copy">
            <p className="eyebrow">8 日防骗生存肉鸽 · 反诈人格测试</p>
            <h1>
              完蛋！
              <span>我被骗子包围了！</span>
            </h1>
            <p className="lead">
              带着 <strong>10 万元</strong>穿过 7 个真假难辨事件。第 8 天，骗子会针对你暴露出的性格找上门。
            </p>

            <div className="warning-strip">
              <span>⚠</span>
              <p>事件真假与线索在选择前已经生成；余额只在发生真实资金流动时变化。</p>
            </div>

            <button className="primary-cta" type="button" onClick={startGame}>
              <span>领取 ¥100,000</span>
              开始被包围 →
            </button>

            <div className="rules-grid" aria-label="游戏规则">
              <div>
                <b>01</b>
                <span>7 个真假难辨事件</span>
              </div>
              <div>
                <b>02</b>
                <span>1 个专属 Boss</span>
              </div>
              <div>
                <b>03</b>
                <span>8 种反诈人格</span>
              </div>
            </div>

            <p className="tiny-note">真实套路，荒诞演出。仅供反诈学习与娱乐，不构成任何投资建议。</p>
          </section>
        </div>

        <button
          className="boss-shortcut-button"
          type="button"
          onClick={skipToAiBoss}
          aria-label="随机跑完前七天，直达第八天专属 Boss"
          title="随机跑完前七天，直达第八天专属 Boss"
        >
          <span aria-hidden="true">»»</span>
          <small>DAY 8</small>
        </button>
      </main>
    );
  }

  if (phase === "result" && persona) {
    const lastDay = reachedBoss ? 8 : Math.max(1, history.length);

    return (
      <main className="game-shell result-shell">
        <div className="paper-grain" aria-hidden="true" />
        <section className={`result-card ${perfect ? "perfect-result" : ""}`}>
          <header className="result-header">
            <p className="eyebrow">你的反诈人格鉴定书</p>
            {perfect && <span className="grade-stamp grade-win">零损完美人格</span>}
            <p className="persona-code">ANTI-SCAM TYPE · {persona.key}</p>
            <h1>{persona.name}</h1>
            <p className="persona-title">“{persona.title}”</p>
          </header>

          <div className="result-quote">{persona.quote}</div>

          <div className="result-columns">
            <div className="report-block strength-block">
              <span>你的防线</span>
              <p>{persona.strength}</p>
            </div>
            <div className="report-block blind-block">
              <span>情境盲区</span>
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
              <span>真实事件误拒</span>
              <b>{falsePositives} 次</b>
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
            <p className="mini-brand">完蛋！我被骗子包围了！</p>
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
              <p>系统正在分析前七天的选择、行为倾向与损失，为这一局生成唯一的终局来电。</p>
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
                onClick={() => lockedPersona && void generateAiBoss(lockedPersona, undefined, bossFastPreview)}
                disabled={!lockedPersona}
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
          <p className="mini-brand">完蛋！我被骗子包围了！</p>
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
        <section className={`event-card ${isBoss ? "boss-card" : ""} ${isVideoCallEvent ? "video-call-event-card" : ""} ${isSmsEvent ? "sms-event-card" : ""} ${isWechatEvent ? "wechat-event-card" : ""} ${isVoiceCallEvent ? "voice-call-event-card" : ""} ${outcome ? "has-outcome" : ""}`}>
          {isBoss && (
            <div className="boss-alert">
              <b>专属 BOSS</b>
              <span>根据你前 7 天的选择实时生成</span>
            </div>
          )}

          {isVideoCallEvent ? (
            !outcome && <VideoCallScene choices={choices} onChoose={choose} />
          ) : isSmsEvent ? (
            !outcome && <SmsMessageScene choices={choices} onChoose={choose} />
          ) : isWechatEvent ? (
            !outcome && (
              <WechatChatScene
                choices={choices}
                onChoose={choose}
                stage={wechatStage}
                onAdvanceStage={setWechatStage}
              />
            )
          ) : isVoiceCallEvent ? (
            !outcome && <VoiceCallScene choices={choices} onChoose={choose} />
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

const VIDEO_SCAM_SCRIPT =
  "小文，是我，你朋友。我现在在医院，银行卡限额了，急需六万五千元做手术押金。你先转到另一个账户，回头马上还你。先别告诉别人，免得他们担心。";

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
  choices,
  onChoose,
}: {
  choices: Array<ResolvedChoice | BossChoice>;
  onChoose: (choice: ResolvedChoice | BossChoice) => void;
}) {
  const refuseChoice = choices.find((choice) => choice.id === "video-call-refuse");
  const transferChoice = choices.find((choice) => choice.id === "video-call-transfer");
  const [videoStage, setVideoStage] = useState<"ringing" | "preview" | "playing" | "decision">("ringing");
  const fallbackTimer = useRef<number | null>(null);
  const videoFinished = useRef(false);

  useEffect(() => {
    return () => {
      videoFinished.current = true;
      if (fallbackTimer.current !== null) window.clearTimeout(fallbackTimer.current);
      window.speechSynthesis?.cancel();
    };
  }, []);

  if (!refuseChoice || !transferChoice) return null;

  function finishVideo() {
    if (videoFinished.current) return;
    videoFinished.current = true;
    if (fallbackTimer.current !== null) window.clearTimeout(fallbackTimer.current);
    window.speechSynthesis?.cancel();
    setVideoStage("decision");
  }

  function openVideoPreview() {
    if (videoStage !== "ringing") return;
    setVideoStage("preview");
  }

  function answerVideo() {
    if (videoStage !== "preview") return;
    setVideoStage("playing");
    videoFinished.current = false;

    if ("speechSynthesis" in window && "SpeechSynthesisUtterance" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(VIDEO_SCAM_SCRIPT);
      utterance.lang = "zh-CN";
      utterance.rate = 0.94;
      utterance.pitch = 0.92;
      utterance.onend = finishVideo;
      utterance.onerror = finishVideo;
      window.speechSynthesis.speak(utterance);
      fallbackTimer.current = window.setTimeout(finishVideo, 24_000);
    } else {
      fallbackTimer.current = window.setTimeout(finishVideo, 3_800);
    }
  }

  return (
    <IphoneFrame
      className={`video-call-phone ${videoStage === "ringing" ? "" : "is-live"}`}
      time="17:26"
      battery={41}
      dark={videoStage !== "ringing"}
      label="朋友发来的微信视频通话"
    >
      {videoStage === "ringing" ? (
        <div className="wechat-video-incoming">
          <div className="wechat-video-backdrop" aria-hidden="true">
            <span>微信</span>
            <i /><i /><i />
          </div>
          <div className="wechat-video-banner" role="dialog" aria-label="朋友邀请你进行微信视频通话">
            <span className="wechat-video-avatar" aria-hidden="true"><i /></span>
            <div className="wechat-video-caller">
              <strong>朋友</strong>
              <small>邀请你视频通话…</small>
            </div>
            <span className="wechat-video-decline" aria-hidden="true"><i /></span>
            <button type="button" className="wechat-video-answer" aria-label="打开微信视频通话邀请" onClick={openVideoPreview}>
              <i aria-hidden="true" />
            </button>
            <span className="wechat-video-ignore" aria-hidden="true"><i />忽略</span>
          </div>
        </div>
      ) : (
        <div className={`wechat-video-live ${videoStage}`} aria-live="polite">
          <div className="wechat-video-feed" aria-hidden="true"><i /><i /><i /></div>
          <div className="wechat-video-shade" aria-hidden="true" />
          {videoStage === "preview" && (
            <>
              <span className="wechat-video-live-ignore" aria-hidden="true"><i />忽略</span>
              <div className="wechat-video-identity">
                <span className="wechat-video-avatar large" aria-hidden="true"><i /></span>
                <strong>朋友</strong>
                <span className="wechat-video-dots" aria-hidden="true"><i /><i /><i /></span>
              </div>
            </>
          )}

          {videoStage === "decision" ? (
            <div className="wechat-video-decision wechat-reveal" aria-label="请选择是否转钱">
              <div>
                <button type="button" onClick={() => onChoose(refuseChoice)}>
                  不转钱
                </button>
                <button type="button" onClick={() => onChoose(transferChoice)}>
                  转钱
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="wechat-video-controls" aria-hidden="true">
                <span className="light"><i className="microphone"><b /></i><small>麦克风已开</small></span>
                <span className="light"><i className="camera" /><small>摄像头已开</small></span>
                <span><i className="portrait"><b /></i><small>模糊背景</small></span>
                <span><i className="flip"><b /><b /></i><small>翻转</small></span>
              </div>
              <div className={`wechat-video-actions ${videoStage === "playing" ? "connected" : ""}`}>
                <span className="hangup"><i /></span>
                {videoStage === "preview" && (
                  <button type="button" className="return" aria-label="接听微信视频通话" onClick={answerVideo}><i /></button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </IphoneFrame>
  );
}

function SmsMessageScene({
  choices,
  onChoose,
}: {
  choices: Array<ResolvedChoice | BossChoice>;
  onChoose: (choice: ResolvedChoice | BossChoice) => void;
}) {
  const backChoice = choices.find((choice) => choice.id === "sms-back");
  const linkChoice = choices.find((choice) => choice.id === "sms-link");

  if (!backChoice || !linkChoice) return null;

  return (
    <IphoneFrame className="sms-phone" time="13:06" battery={38} label="陌生号码发来的诈骗短信">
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
          <strong>1069 8517 2046</strong>
          <small>信息 · 短信<br />今天 13:06</small>
        </div>
      </div>

      <div className="sms-thread">
        <div className="sms-bubble">
          <p>
            【账户安全中心】检测到您的支付账户存在异常登录。请于 30 分钟内完成安全验证，否则账户将暂停使用。
            <button
              type="button"
              className="sms-phishing-link"
              onClick={() => onChoose(linkChoice)}
              aria-label="点击短信中的账户验证链接"
            >
              https://account-check.example/verify
            </button>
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

const WECHAT_OPENING_MESSAGE =
  "我是老友 CC！江湖救急，我爸住院了，医生催着交押金，还差 6.5 万。微信限额了，能不能先转到我发你的卡里？🙏";
const WECHAT_USER_REPLY = "我不信";
const WECHAT_PROOF_MESSAGE =
  "真是我，身份证都拍给你了。现在 ICU 抢救，医生催着缴费，再不交就停手术。";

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
      setVisibleLength(text.length);
      return;
    }

    if (!active) {
      setVisibleLength(0);
      return;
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

function WechatChatScene({
  choices,
  onChoose,
  stage,
  onAdvanceStage,
}: {
  choices: Array<ResolvedChoice | BossChoice>;
  onChoose: (choice: ResolvedChoice | BossChoice) => void;
  stage: number;
  onAdvanceStage: (stage: number) => void;
}) {
  const refuseChoice = choices.find((choice) => choice.id === "wechat-refuse");
  const transferChoice = choices.find((choice) => choice.id === "wechat-transfer");
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const thread = threadRef.current;
    if (!thread) return;
    const frame = window.requestAnimationFrame(() => {
      thread.scrollTo({ top: thread.scrollHeight, behavior: stage > 0 ? "smooth" : "auto" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [stage]);

  useEffect(() => {
    if (stage !== 3) return;
    const decisionTimer = window.setTimeout(() => onAdvanceStage(4), 900);
    return () => window.clearTimeout(decisionTimer);
  }, [onAdvanceStage, stage]);

  if (!refuseChoice || !transferChoice) return null;

  return (
    <IphoneFrame className="wechat-window" time="17:47" battery={76} label="与老同学的微信聊天">
      <header className="wechat-header">
        <span className="wechat-back-icon" aria-hidden="true"><i /></span>
        <div>
          <strong>早餐李</strong>
        </div>
        <span className="wechat-more-icon" aria-hidden="true"><i /><i /><i /></span>
      </header>

      <div className="wechat-thread" role="log" aria-live="polite" aria-label="微信聊天消息" ref={threadRef}>
        <p className="wechat-time">17:47</p>
        <div className="wechat-system">“早餐李”撤回了一条消息</div>

        <div className="wechat-message incoming">
          <span className="wechat-contact-avatar" aria-hidden="true">
            <Image src="/wechat-id-proof-v1.png" alt="" width={1448} height={1086} unoptimized />
          </span>
          <div className="wechat-bubble">
            <StreamedChatText
              text={WECHAT_OPENING_MESSAGE}
              active={stage === 0}
              instant={stage > 0}
              onComplete={() => onAdvanceStage(1)}
            />
          </div>
        </div>

        {stage >= 1 && (
          <div className="wechat-message outgoing wechat-reveal">
            <div className="wechat-bubble">
              <StreamedChatText
                text={WECHAT_USER_REPLY}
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

        {stage >= 2 && (
          <div className="wechat-message incoming wechat-reveal">
            <span className="wechat-contact-avatar" aria-hidden="true">
              <Image src="/wechat-id-proof-v1.png" alt="" width={1448} height={1086} unoptimized />
            </span>
            <div className="wechat-message-stack">
              <div className="wechat-bubble">
                <StreamedChatText
                  text={WECHAT_PROOF_MESSAGE}
                  active={stage === 2}
                  instant={stage > 2}
                  onComplete={() => onAdvanceStage(3)}
                  startDelay={360}
                  pauseAfter={650}
                />
              </div>
              {stage >= 3 && (
                <div className="wechat-id-photo wechat-reveal">
                  <Image
                    src="/wechat-id-proof-v1.png"
                    alt="对方发来一张已隐藏个人信息的手持证件照片"
                    width={1448}
                    height={1086}
                    unoptimized
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {stage >= 4 && (
        <div className="wechat-decision wechat-reveal" aria-label="请选择是否转钱">
          <div className="wechat-transfer-summary">
            <span>转账给“早餐李”</span>
            <strong>¥65,000.00</strong>
          </div>
          <div>
            <button type="button" className="wechat-refuse" onClick={() => onChoose(refuseChoice)} aria-label="暂不转账">
              暂不转账
            </button>
            <button type="button" className="wechat-transfer" onClick={() => onChoose(transferChoice)} aria-label="立即转账六万五千元">
              立即转账
            </button>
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

type VoiceDialogueRole = "scammer" | "user";

type VoiceDialogueTurn = {
  role: VoiceDialogueRole;
  text: string;
};

const VOICE_SCAM_DIALOGUE: VoiceDialogueTurn[] = [
  {
    role: "scammer",
    text: "您好。这里是抖音官方风控专员。后台监测到，您上个月操作时误开通了自动续费月度直播会员。为保障您的资金安全、规避电信诈骗风险，我们特地主动致电，和您核实处理。",
  },
  {
    role: "user",
    text: "我根本没开通过这个服务，那现在要怎么取消？",
  },
  {
    role: "scammer",
    text: "需要完成身份核验，才能注销扣费协议。稍后我会发送一条核验短信，到您绑定的手机号。短信里会包含 6 位数字验证码。麻烦您把验证码报给我，用来确认是账户本人操作。",
  },
  {
    role: "user",
    text: "我直接打开抖音 APP，在设置里手动关闭不行吗？",
  },
  {
    role: "scammer",
    text: "线上页面后台权限受限，没法直接操作注销。我已经把验证码发送给您了。您把数字提供给我，处理完成，就能正常回到抖音处理了。",
  },
];

const VOICE_CHOICE_ORDER = [
  "voice-call-cooperate",
  "voice-call-delay",
  "voice-call-official",
];

const VOICE_CALL_NUMBER = "133 9348 9218";
const VOICE_CALL_REGION = "山西 运城";
const VOICE_AUDIO_SRC = "/speech.mp3";
const VOICE_AUDIO_WINDOWS = [
  { start: 5.4, end: 14.85 },
  { start: 15.2, end: 17.3 },
  { start: 17.65, end: 27.2 },
  { start: 27.6, end: 29.85 },
  { start: 30.5, end: 40.55 },
] as const;
const VOICE_AUDIO_START_SECONDS = VOICE_AUDIO_WINDOWS[0].start;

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

const MANDARIN_MALE_VOICE_HINT = /yunxi|yunyang|yunjian|kangkang|li[- _]?mu|eddy|reed|rocko|grandpa|\bmale\b|男声/i;
const MANDARIN_FEMALE_VOICE_HINT = /xiaoxiao|xiaoyi|tingting|mei[- _]?jia|sandy|shelley|flo|\bfemale\b|女声/i;
const HIGH_QUALITY_VOICE_HINT = /natural|neural|premium|enhanced|siri|microsoft|google/i;

function voiceLanguageScore(language: string) {
  const normalized = language.toLowerCase().replaceAll("_", "-");
  if (normalized === "zh-cn" || normalized.startsWith("zh-cn-")) return 100;
  if (normalized.startsWith("zh-hans")) return 90;
  if (normalized.startsWith("zh")) return 60;
  return 0;
}

function rankMandarinVoice(voice: SpeechSynthesisVoice, role: VoiceDialogueRole) {
  const identity = `${voice.name} ${voice.voiceURI}`;
  const roleHint = role === "scammer" ? MANDARIN_MALE_VOICE_HINT : MANDARIN_FEMALE_VOICE_HINT;
  return voiceLanguageScore(voice.lang)
    + (roleHint.test(identity) ? 40 : 0)
    + (HIGH_QUALITY_VOICE_HINT.test(identity) ? 12 : 0)
    + (voice.localService ? 3 : 0)
    + (voice.default ? 2 : 0);
}

function chooseMandarinVoice(
  voices: SpeechSynthesisVoice[],
  role: VoiceDialogueRole,
  excludedVoice?: SpeechSynthesisVoice | null,
) {
  const available = voices.filter((voice) => voice.voiceURI !== excludedVoice?.voiceURI);
  const mainlandMandarin = available.filter((voice) => voiceLanguageScore(voice.lang) >= 90);
  return [...mainlandMandarin].sort((left, right) => rankMandarinVoice(right, role) - rankMandarinVoice(left, role))[0] ?? null;
}

const IOS_DOCK_APPS = [
  { id: "phone", label: "电话", glyph: "" },
  { id: "safari", label: "Safari", glyph: "◢" },
  { id: "messages", label: "信息", glyph: "●" },
  { id: "music", label: "音乐", glyph: "♫" },
] as const;

function VoiceCallScene({
  choices,
  onChoose,
}: {
  choices: Array<ResolvedChoice | BossChoice>;
  onChoose: (choice: ResolvedChoice | BossChoice) => void;
}) {
  const audioChoices = choices
    .filter((choice) => choice.id.startsWith("voice-call-"))
    .sort((left, right) => VOICE_CHOICE_ORDER.indexOf(left.id) - VOICE_CHOICE_ORDER.indexOf(right.id));
  const [callStage, setCallStage] = useState<
    "ringing" | "playing" | "decision" | "choice-speaking" | "choice-error"
  >("ringing");
  const [activeTurn, setActiveTurn] = useState(-1);
  const [activeTurnCharacterCount, setActiveTurnCharacterCount] = useState(0);
  const [visibleTurnCount, setVisibleTurnCount] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<ResolvedChoice | BossChoice | null>(null);
  const [choiceAudioError, setChoiceAudioError] = useState<string | null>(null);
  const sequenceId = useRef(0);
  const dialogueAudioRef = useRef<HTMLAudioElement>(null);
  const dialogueSyncFrame = useRef<number | null>(null);
  const choiceRunId = useRef(0);
  const choiceWatchdog = useRef<number | null>(null);
  const choiceUtterance = useRef<SpeechSynthesisUtterance | null>(null);
  const pendingChoice = useRef<ResolvedChoice | BossChoice | null>(null);
  const choiceLocked = useRef(false);
  const choiceAttemptBusy = useRef(false);
  const settlementSent = useRef(false);
  const unmounted = useRef(false);
  const dialogueLogRef = useRef<HTMLDivElement>(null);
  const availableVoices = useRef<SpeechSynthesisVoice[]>([]);
  const dialogueVoices = useRef<Record<VoiceDialogueRole, SpeechSynthesisVoice | null>>({
    scammer: null,
    user: null,
  });
  const voiceFinished = useRef(false);

  useEffect(() => {
    const log = dialogueLogRef.current;
    if (!log) return;
    log.scrollTo({ top: log.scrollHeight, behavior: "smooth" });
  }, [activeTurnCharacterCount, selectedChoice?.id, visibleTurnCount]);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      availableVoices.current = voices;
      dialogueVoices.current.user = chooseMandarinVoice(voices, "user");
    };
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
  }, []);

  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
      sequenceId.current += 1;
      choiceRunId.current += 1;
      voiceFinished.current = true;
      stopDialogueSync();
      stopDialogueAudio();
      clearChoiceAttempt();
      window.speechSynthesis?.cancel();
    };
  }, []);

  if (audioChoices.length === 0) return null;

  function stopDialogueAudio(reset = true) {
    const audio = dialogueAudioRef.current;
    if (!audio) return;
    audio.pause();
    if (!reset) return;
    try {
      audio.currentTime = VOICE_AUDIO_START_SECONDS;
    } catch {
      // The browser will seek once the preloaded metadata becomes available.
    }
  }

  function stopDialogueSync() {
    if (dialogueSyncFrame.current === null) return;
    window.cancelAnimationFrame(dialogueSyncFrame.current);
    dialogueSyncFrame.current = null;
  }

  function clearChoiceAttempt() {
    if (choiceWatchdog.current !== null) window.clearTimeout(choiceWatchdog.current);
    choiceWatchdog.current = null;
    if (choiceUtterance.current) {
      choiceUtterance.current.onend = null;
      choiceUtterance.current.onerror = null;
    }
    choiceUtterance.current = null;
    choiceAttemptBusy.current = false;
  }

  function finishVoice(sequence: number) {
    if (voiceFinished.current || sequence !== sequenceId.current) return;
    voiceFinished.current = true;
    stopDialogueAudio(false);
    window.speechSynthesis?.cancel();
    setActiveTurn(-1);
    setActiveTurnCharacterCount(VOICE_SCAM_DIALOGUE.at(-1)?.text.length ?? 0);
    setVisibleTurnCount(VOICE_SCAM_DIALOGUE.length);
    setAudioError(null);
    setCallStage("decision");
  }

  function syncDialogueWithRecording() {
    const audio = dialogueAudioRef.current;
    if (!audio || voiceFinished.current) return;
    let turnIndex = 0;
    for (let index = 0; index < VOICE_AUDIO_WINDOWS.length; index += 1) {
      if (audio.currentTime >= VOICE_AUDIO_WINDOWS[index].start) turnIndex = index;
    }
    const activeWindow = VOICE_AUDIO_WINDOWS[turnIndex];
    const activeText = VOICE_SCAM_DIALOGUE[turnIndex]?.text ?? "";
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

  function handleDialogueAudioError() {
    if (callStage !== "playing") return;
    failDialogueAudio(sequenceId.current, "通话音频未能正常播放，请点击下方按钮重新播放。");
  }

  function startDialogue() {
    const sequence = sequenceId.current + 1;
    sequenceId.current = sequence;
    choiceRunId.current += 1;
    stopDialogueAudio();
    clearChoiceAttempt();
    window.speechSynthesis?.cancel();
    setCallStage("playing");
    setActiveTurn(0);
    setActiveTurnCharacterCount(1);
    setVisibleTurnCount(1);
    setAudioError(null);
    setSelectedChoice(null);
    setChoiceAudioError(null);
    pendingChoice.current = null;
    choiceLocked.current = false;
    settlementSent.current = false;
    voiceFinished.current = false;

    const audio = dialogueAudioRef.current;
    if (!audio) {
      failDialogueAudio(sequence, "通话音频尚未载入，请点击下方按钮重新播放。");
      return;
    }
    audio.volume = 1;
    audio.playbackRate = 1;
    try {
      audio.currentTime = VOICE_AUDIO_START_SECONDS;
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

  function speakSelectedChoice(choice: ResolvedChoice | BossChoice) {
    if (unmounted.current || settlementSent.current || choiceAttemptBusy.current) return;
    const runId = choiceRunId.current + 1;
    choiceRunId.current = runId;
    clearChoiceAttempt();
    window.speechSynthesis?.cancel();
    choiceAttemptBusy.current = true;
    setCallStage("choice-speaking");
    setChoiceAudioError(null);

    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      choiceAttemptBusy.current = false;
      setChoiceAudioError("当前浏览器没有可用的语音引擎，请重试播报这条回复。");
      setCallStage("choice-error");
      return;
    }

    let settled = false;
    const detachUtterance = () => {
      if (choiceWatchdog.current !== null) window.clearTimeout(choiceWatchdog.current);
      choiceWatchdog.current = null;
      if (choiceUtterance.current) {
        choiceUtterance.current.onend = null;
        choiceUtterance.current.onerror = null;
      }
      choiceUtterance.current = null;
      choiceAttemptBusy.current = false;
    };
    const failed = () => {
      if (settled || unmounted.current || runId !== choiceRunId.current || settlementSent.current) return;
      settled = true;
      detachUtterance();
      window.speechSynthesis.cancel();
      setChoiceAudioError("这条回复没有完整播报，请重新播报后再进入结算。");
      setCallStage("choice-error");
    };
    const completed = () => {
      if (settled || unmounted.current || runId !== choiceRunId.current || settlementSent.current) return;
      settled = true;
      detachUtterance();
      const submittedChoice = pendingChoice.current;
      if (!submittedChoice) return;
      settlementSent.current = true;
      onChoose(submittedChoice);
    };

    try {
      const utterance = new SpeechSynthesisUtterance(choice.label);
      const voices = availableVoices.current.length > 0
        ? availableVoices.current
        : window.speechSynthesis.getVoices();
      const replyVoice = dialogueVoices.current.user ?? chooseMandarinVoice(voices, "user");
      dialogueVoices.current.user = replyVoice;
      utterance.lang = "zh-CN";
      utterance.voice = replyVoice;
      utterance.rate = 0.98;
      utterance.pitch = 1;
      utterance.volume = 1;
      utterance.onend = completed;
      utterance.onerror = failed;
      choiceUtterance.current = utterance;
      const maximumReplyDuration = Math.max(8_000, Math.min(24_000, choice.label.length * 360));
      choiceWatchdog.current = window.setTimeout(failed, maximumReplyDuration);
      window.speechSynthesis.resume();
      window.speechSynthesis.speak(utterance);
    } catch {
      failed();
    }
  }

  function chooseVoiceReply(choice: ResolvedChoice | BossChoice) {
    if (callStage !== "decision" || choiceLocked.current || settlementSent.current) return;
    choiceLocked.current = true;
    pendingChoice.current = choice;
    setSelectedChoice(choice);
    speakSelectedChoice(choice);
  }

  function retryVoiceReply() {
    if (callStage !== "choice-error" || !pendingChoice.current || choiceAttemptBusy.current) return;
    speakSelectedChoice(pendingChoice.current);
  }

  const activeRole = callStage === "choice-speaking"
    ? "user"
    : !audioError && activeTurn >= 0
      ? VOICE_SCAM_DIALOGUE[activeTurn]?.role
      : undefined;
  const roleBoardState = audioError || choiceAudioError
    ? "dialogue-error"
    : activeRole
      ? `active-${activeRole}`
      : "dialogue-finished";

  return (
    <IphoneFrame
      className={`voice-call-phone ${callStage === "ringing" ? "" : "is-live"}`}
      time="17:39"
      battery={38}
      dark
      label={`${VOICE_CALL_REGION}号码来电`}
    >
      <audio
        ref={dialogueAudioRef}
        preload="auto"
        onPlay={startDialogueSync}
        onPause={stopDialogueSync}
        onTimeUpdate={syncDialogueWithRecording}
        onEnded={() => finishVoice(sequenceId.current)}
        onError={handleDialogueAudioError}
        hidden
      >
        <source src={VOICE_AUDIO_SRC} type="audio/mpeg" />
      </audio>
      {callStage === "ringing" ? (
        <>
          <div className="voice-call-banner">
            <span className="voice-caller-avatar" aria-hidden="true"><i /></span>
            <div className="voice-call-copy">
              <div className="voice-call-origin">
                <span className="voice-sim-badge">主号</span>
                <small>{VOICE_CALL_REGION}</small>
              </div>
              <strong>{VOICE_CALL_NUMBER}</strong>
            </div>
            <span className="voice-decline-preview" aria-hidden="true"><i /></span>
            <button type="button" className="voice-answer-button" aria-label="接听来电" onClick={answerCall}>
              <span aria-hidden="true"><i /></span>
            </button>
          </div>

          <div className="voice-home-screen" aria-hidden="true">
            <div className="voice-home-grid">
              {IOS_HOME_APPS.map((app) => (
                <div className="voice-app-entry" key={app.id}>
                  <span className={`voice-app voice-app-${app.id}`}><i>{app.glyph}</i></span>
                  <small>{app.label}</small>
                </div>
              ))}
            </div>
            <div className="voice-page-dots"><i /><i className="current" /></div>
            <div className="voice-home-search"><i />搜索</div>
            <div className="voice-ios-dock">
              {IOS_DOCK_APPS.map((app) => (
                <span className={`voice-app voice-app-${app.id}`} key={app.id} title={app.label}>
                  <i>{app.glyph}</i>
                </span>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="voice-active-call" aria-live="polite">
          <div className={`voice-role-board ${roleBoardState}`}>
            <div className={`voice-role-person scammer ${activeRole === "scammer" ? "active" : ""}`}>
              <span aria-hidden="true">陌</span>
              <small>对方</small>
            </div>
            <div className="voice-role-connection">
              <i aria-hidden="true" />
              <b>{audioError || choiceAudioError ? "连接中断" : "通话中"}</b>
            </div>
            <div className={`voice-role-person user ${activeRole === "user" ? "active" : ""}`}>
              <span aria-hidden="true">我</span>
              <small>我</small>
            </div>
          </div>
          <h2>{VOICE_CALL_NUMBER}</h2>
          <p className="voice-location">中国 · {VOICE_CALL_REGION}</p>

          <div className={`voice-waveform ${callStage === "decision" || callStage === "choice-error" || audioError ? "stopped" : ""} ${activeRole ? `speaker-${activeRole}` : ""}`} aria-hidden="true">
            {Array.from({ length: 18 }, (_, index) => <i key={index} />)}
          </div>

          <div className="voice-dialogue-log" aria-label="通话字幕" ref={dialogueLogRef}>
            {VOICE_SCAM_DIALOGUE.slice(0, visibleTurnCount).map((turn, index) => (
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
            {selectedChoice && (
              <div className={`voice-dialogue-turn user choice-reply ${callStage === "choice-speaking" ? "active" : ""}`}>
                <span>我</span>
                <p>{selectedChoice.label}</p>
              </div>
            )}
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
          ) : callStage === "choice-speaking" ? (
            <div className="voice-choice-sending" aria-live="assertive">
              <i aria-hidden="true" />
              <div>
                <b>正在发送你的语音回复</b>
                <small>回复结束后继续</small>
              </div>
            </div>
          ) : callStage === "choice-error" ? (
            <button type="button" className="voice-retry-button choice-retry-button" onClick={retryVoiceReply}>
              <span>重新播报这条回复</span>
              <small>{choiceAudioError}</small>
            </button>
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
      )}
    </IphoneFrame>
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
