"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  MARK_META,
  PERSONAS,
  createBoss,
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
  type TruthKind,
} from "./game-data";

type Phase = "intro" | "event" | "boss" | "result";

type Outcome = {
  truthLabel: string;
  result: string;
  tip: string;
  delta: number;
  after: number;
  notes: string[];
  bossOutcome?: BossOutcome;
  ending?: string;
};

type HistoryItem = {
  day: number;
  title: string;
  choice: string;
  delta: number;
  after: number;
  traits: AxisScores;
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
  const [bossOutcome, setBossOutcome] = useState<BossOutcome | null>(null);
  const [bossResult, setBossResult] = useState<Outcome | null>(null);
  const [copied, setCopied] = useState(false);
  const choiceLock = useRef(false);

  const currentEvent = deck[eventIndex];
  const persona = lockedPersona ? PERSONAS[lockedPersona] : null;
  const currentScenario = phase === "boss" ? boss : currentEvent;
  const day = phase === "boss" || phase === "result" ? 7 : eventIndex + 1;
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

  function scrollHome() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startGame() {
    const run = createRun();
    setDeck(run.events.slice(0, 6));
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
    setBossOutcome(null);
    setBossResult(null);
    setCopied(false);
    choiceLock.current = false;
    setPhase("event");
    scrollHome();
  }

  function choose(choice: ResolvedChoice | BossChoice) {
    if (choiceLock.current || outcome || !currentScenario) return;
    choiceLock.current = true;

    const isBoss = phase === "boss";
    const nextBalance = Math.max(0, balance + choice.delta);
    const notes: string[] = [];
    setBalance(nextBalance);

    if (isBoss) {
      const selected = choice as BossChoice;
      const nextOutcome: Outcome = {
        truthLabel: boss?.truthLabel ?? "真相揭晓 · 这是专属骗局",
        result: selected.result,
        tip: selected.tip,
        delta: selected.delta,
        after: nextBalance,
        notes,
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
      const meta = MARK_META[selected.mark];
      notes.push(`获得本局印记「${meta.name}」：${meta.description}`);
    }

    setScores(nextScores);
    setFalsePositives(nextFalsePositives);
    setGrossLoss(nextGrossLoss);
    setMarks(nextMarks);
    setHistory((items) => [
      ...items,
      {
        day: eventIndex + 1,
        title: currentEvent.title,
        choice: selected.label,
        delta: selected.delta,
        after: nextBalance,
        traits: selected.traits,
      },
    ]);

    if (nextBalance <= 0 || eventIndex === 5) {
      const personaKey = personaKeyFromScores(nextScores, selected.traits);
      setLockedPersona(personaKey);
      if (nextBalance > 0 && eventIndex === 5) {
        setBoss(createBoss(personaKey));
      }
    }

    setOutcome({
      truthLabel: currentEvent.truthLabel,
      result: selected.result,
      tip: selected.tip,
      delta: selected.delta,
      after: nextBalance,
      notes,
    });
  }

  function continueRun() {
    if (!outcome) return;
    const bankrupt = outcome.after <= 0;
    setOutcome(null);
    choiceLock.current = false;

    if (phase === "boss" || bankrupt) {
      setPhase("result");
    } else if (eventIndex === 5) {
      setSceneMarks(marks);
      setPhase("boss");
    } else {
      setSceneMarks(marks);
      setEventIndex((index) => index + 1);
    }

    scrollHome();
  }

  async function copyResult() {
    if (!persona) return;
    const bossLine = reachedBoss ? "我撑到了第 7 天专属 Boss" : "我未能撑到第 7 天";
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
            <Image src="/cover.png" alt="" width={1080} height={1440} priority unoptimized />
            <span className="poster-tape poster-tape-one" />
            <span className="poster-tape poster-tape-two" />
          </div>

          <section className="intro-copy">
            <p className="eyebrow">7 日防骗生存肉鸽 · 反诈人格测试</p>
            <h1>
              完蛋！
              <span>我被骗子包围了！</span>
            </h1>
            <p className="lead">
              带着 <strong>10 万元</strong>穿过 6 个真假难辨事件。第 7 天，骗子会针对你暴露出的性格找上门。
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
                <span>6 个真假难辨事件</span>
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
      </main>
    );
  }

  if (phase === "result" && persona) {
    const lastDay = reachedBoss ? 7 : Math.max(1, history.length);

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
                <span>第 7 天 · 专属 Boss 判词</span>
                <h2>{bossResult.ending}</h2>
                <p>{bossResult.result}</p>
              </div>
            ) : (
              <div>
                <span>本局生存记录</span>
                <h2>未能撑到第 7 天</h2>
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

          {marks.length > 0 && (
            <div className="final-statuses" aria-label="本局印记">
              {marks.map((mark) => (
                <span key={mark} title={MARK_META[mark].description}>
                  {MARK_META[mark].icon} {MARK_META[mark].name}
                </span>
              ))}
            </div>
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

  if (!currentScenario) return null;

  const choices = currentScenario.choices;
  const isBoss = phase === "boss";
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
          <h1>{isBoss ? "第 7 天 · Boss 来电" : `第 ${day} 天 · 生存中`}</h1>
        </div>
        <div className="day-progress" aria-label={`当前第 ${day} 天，共 7 天`}>
          {Array.from({ length: 7 }, (_, index) => (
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
        <section className={`event-card ${isBoss ? "boss-card" : ""}`}>
          {isBoss && (
            <div className="boss-alert">
              <b>WARNING</b>
              <span>它是根据你前 6 天的选择来的</span>
            </div>
          )}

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
              {outcome.notes.map((note) => (
                <p className="modifier-note" key={note}>{note}</p>
              ))}
              <div className="safety-tip">
                <span>反诈提示</span>
                <p>{outcome.tip}</p>
              </div>
              <button type="button" className="continue-button" onClick={continueRun}>
                {outcome.after <= 0
                  ? "查看我的反诈人格"
                  : isBoss
                    ? "查看我的反诈人格"
                    : eventIndex === 5
                      ? "接听专属 Boss"
                      : "进入下一天"} →
              </button>
            </div>
          )}
        </section>

        <aside className="run-panel">
          <div className="run-stamp">DAY #{String(day).padStart(2, "0")}</div>
          <h2>本局印记</h2>
          {marks.length === 0 ? (
            <p className="empty-status">目前还没有哪段经历跟着你进入下一天。</p>
          ) : (
            <div className="status-list" aria-live="polite">
              {marks.map((mark) => (
                <div className="status-item" key={mark}>
                  <span>{MARK_META[mark].icon}</span>
                  <div>
                    <b>{MARK_META[mark].name}</b>
                    <small>{MARK_META[mark].description}</small>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="run-rule">
            <b>生存守则</b>
            <p>没有永远安全的按钮。线索只帮助你判断，不替你保证结果。</p>
          </div>
        </aside>
      </div>
    </main>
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
