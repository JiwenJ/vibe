"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  EVENTS,
  PERSONAS,
  STATUS_META,
  personaKeyFromScores,
  type BossChoice,
  type BossGrade,
  type GameChoice,
  type GameEvent,
  type PersonaKey,
  type StatusId,
  type TraitScores,
} from "./game-data";

type Phase = "intro" | "event" | "boss" | "result";

type Outcome = {
  result: string;
  tip: string;
  delta: number;
  after: number;
  notes: string[];
  grade?: BossGrade;
  ending?: string;
};

type HistoryItem = {
  day: number;
  title: string;
  choice: string;
  delta: number;
  after: number;
  traits: TraitScores;
};

const INITIAL_BALANCE = 100_000;
const INITIAL_TRAITS: TraitScores = { trust: 0, evidence: 0, risk: 0 };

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

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const next = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[next]] = [copy[next], copy[index]];
  }
  return copy;
}

function applyStatusModifiers(choice: GameChoice, statuses: StatusId[]) {
  let delta = choice.delta;
  const notes: string[] = [];

  if (statuses.includes("greed") && choice.traits.risk > 0) {
    delta = Math.round(delta * (delta < 0 ? 1.25 : 1.35));
    notes.push("受「占便宜上瘾」影响，本次高风险结果被放大。 ");
  }

  if (statuses.includes("cautious") && choice.traits.trust < 0) {
    delta -= 800;
    notes.push("受「草木皆兵」影响，你为过度防御付出了一点机会成本。 ");
  }

  if (statuses.includes("overheated") && choice.traits.evidence > 0) {
    delta -= 700;
    notes.push("受「脑子过热」影响，本次核验额外消耗了精力折算金。 ");
  }

  if (statuses.includes("familyWatch") && choice.traits.trust > 0 && delta < 0) {
    delta = Math.round(delta * 0.8);
    notes.push("家族群及时弹出提醒，替你拦下了 20% 的损失。 ");
  }

  return { delta, notes };
}

function axisWidth(score: number) {
  return `${Math.min(92, Math.max(8, 50 + score * 7))}%`;
}

function settleBalance({
  balance,
  delta,
  isBoss,
  rescueUsed,
}: {
  balance: number;
  delta: number;
  isBoss: boolean;
  rescueUsed: boolean;
}) {
  const rawBalance = balance + delta;

  if (!isBoss && rawBalance <= 0 && !rescueUsed) {
    return {
      balance: 20_000,
      rescued: true,
      bankruptcyIncrement: 1,
      potentialLoss: 0,
      notes: ["妈妈紧急转来 ¥20,000。你获得永久状态「家族群重点保护对象」。"],
    };
  }

  if (rawBalance <= 0) {
    return {
      balance: 0,
      rescued: false,
      bankruptcyIncrement: balance > 0 ? 1 : 0,
      potentialLoss: Math.max(0, Math.abs(rawBalance)),
      notes: ["余额已经归零，超出的损失被记入「潜在负债」，但你仍会被送进第 7 天。 "],
    };
  }

  return {
    balance: rawBalance,
    rescued: false,
    bankruptcyIncrement: 0,
    potentialLoss: 0,
    notes: [] as string[],
  };
}

export default function Home() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [deck, setDeck] = useState<GameEvent[]>([]);
  const [eventIndex, setEventIndex] = useState(0);
  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [traits, setTraits] = useState<TraitScores>(INITIAL_TRAITS);
  const [statuses, setStatuses] = useState<StatusId[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [rescueUsed, setRescueUsed] = useState(false);
  const [bankruptcyCount, setBankruptcyCount] = useState(0);
  const [potentialLoss, setPotentialLoss] = useState(0);
  const [lockedPersona, setLockedPersona] = useState<PersonaKey | null>(null);
  const [bossResult, setBossResult] = useState<Outcome | null>(null);
  const [copied, setCopied] = useState(false);
  const choiceLock = useRef(false);

  const currentEvent = deck[eventIndex];
  const persona = lockedPersona ? PERSONAS[lockedPersona] : null;
  const currentScenario = phase === "boss" ? persona?.boss : currentEvent;
  const day = phase === "boss" || phase === "result" ? 7 : eventIndex + 1;

  const mostDefiningChoices = useMemo(
    () =>
      [...history]
        .sort(
          (left, right) =>
            Math.abs(right.traits.trust) +
              Math.abs(right.traits.evidence) +
              Math.abs(right.traits.risk) -
            (Math.abs(left.traits.trust) +
              Math.abs(left.traits.evidence) +
              Math.abs(left.traits.risk)),
        )
        .slice(0, 2),
    [history],
  );

  function scrollHome() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startGame() {
    setDeck(shuffle(EVENTS).slice(0, 6));
    setEventIndex(0);
    setBalance(INITIAL_BALANCE);
    setTraits(INITIAL_TRAITS);
    setStatuses([]);
    setOutcome(null);
    setHistory([]);
    setRescueUsed(false);
    setBankruptcyCount(0);
    setPotentialLoss(0);
    setLockedPersona(null);
    setBossResult(null);
    setCopied(false);
    choiceLock.current = false;
    setPhase("event");
    scrollHome();
  }

  function choose(choice: GameChoice | BossChoice) {
    if (choiceLock.current || outcome || !currentScenario) return;
    choiceLock.current = true;

    const isBoss = phase === "boss";
    const modified = applyStatusModifiers(choice, statuses);
    const settlement = settleBalance({
      balance,
      delta: modified.delta,
      isBoss,
      rescueUsed,
    });
    const statusAfterChoice = choice.addStatus
      ? Array.from(new Set([...statuses, choice.addStatus]))
      : statuses;
    const nextStatuses = settlement.rescued
      ? Array.from(new Set([...statusAfterChoice, "familyWatch" as StatusId]))
      : statusAfterChoice;

    if (settlement.rescued) {
      setRescueUsed(true);
    }
    if (settlement.bankruptcyIncrement > 0) {
      setBankruptcyCount((count) => count + settlement.bankruptcyIncrement);
    }
    if (settlement.potentialLoss > 0) {
      setPotentialLoss((value) => value + settlement.potentialLoss);
    }

    setBalance(settlement.balance);
    setStatuses(nextStatuses);

    const nextOutcome: Outcome = {
      result: choice.result,
      tip: choice.tip,
      delta: modified.delta,
      after: settlement.balance,
      notes: [...modified.notes, ...settlement.notes],
      ...(isBoss && "grade" in choice
        ? { grade: choice.grade, ending: choice.ending }
        : {}),
    };

    if (isBoss) {
      setBossResult(nextOutcome);
    } else {
      const nextTraits = {
        trust: traits.trust + choice.traits.trust,
        evidence: traits.evidence + choice.traits.evidence,
        risk: traits.risk + choice.traits.risk,
      };
      setTraits(nextTraits);
      setHistory((items) => [
        ...items,
        {
          day: eventIndex + 1,
          title: currentScenario.title,
          choice: choice.label,
          delta: modified.delta,
          after: settlement.balance,
          traits: choice.traits,
        },
      ]);

      if (eventIndex === 5) {
        setLockedPersona(personaKeyFromScores(nextTraits));
      }
    }

    setOutcome(nextOutcome);
  }

  function continueRun() {
    if (!outcome) return;
    setOutcome(null);
    choiceLock.current = false;

    if (phase === "boss") {
      setPhase("result");
    } else if (eventIndex === 5) {
      setPhase("boss");
    } else {
      setEventIndex((index) => index + 1);
    }

    scrollHome();
  }

  async function copyResult() {
    if (!persona || !bossResult) return;
    const text = `我的反诈人格是「${persona.name}」：${persona.quote}\n最终余额 ${money(balance)}，Boss 结局：${bossResult.ending}。\n《完蛋！我被骗子包围了！》`;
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
            <Image src="/cover.png" alt="" width={1080} height={1440} priority />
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
              带着 <strong>10 万元</strong>活过 7 天。前六天你认识自己，第七天骗子开始认识你。
            </p>

            <div className="warning-strip">
              <span>⚠</span>
              <p>这里没有标准答案。核验要花时间，拒绝会伤人情，相信可能让你一夜返贫。</p>
            </div>

            <button className="primary-cta" type="button" onClick={startGame}>
              <span>领取 ¥100,000</span>
              开始被包围 →
            </button>

            <div className="rules-grid" aria-label="游戏规则">
              <div>
                <b>01</b>
                <span>6 个随机骗局</span>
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

  if (phase === "result" && persona && bossResult) {
    const gradeText = {
      win: "反杀成功",
      mixed: "惊险止损",
      lose: "防线失守",
    }[bossResult.grade ?? "mixed"];

    return (
      <main className="game-shell result-shell">
        <div className="paper-grain" aria-hidden="true" />
        <section className="result-card">
          <header className="result-header">
            <p className="eyebrow">你的反诈人格鉴定书</p>
            <span className={`grade-stamp grade-${bossResult.grade ?? "mixed"}`}>{gradeText}</span>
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
              <span>致命盲区</span>
              <p>{persona.blindSpot}</p>
            </div>
          </div>

          <section className="axis-report" aria-label="人格维度">
            <AxisRow left="默认怀疑" right="默认信任" value={axisWidth(traits.trust)} />
            <AxisRow left="直觉判断" right="证据核验" value={axisWidth(traits.evidence)} />
            <AxisRow left="规避风险" right="愿意博弈" value={axisWidth(traits.risk)} />
          </section>

          <section className="boss-verdict">
            <div className="boss-icon">☎</div>
            <div>
              <span>第 7 天 · 专属 Boss 结局</span>
              <h2>{bossResult.ending}</h2>
              <p>{bossResult.result}</p>
            </div>
          </section>

          <div className="survival-stats">
            <div>
              <span>最终余额</span>
              <b>{money(balance)}</b>
            </div>
            <div>
              <span>破产次数</span>
              <b>{bankruptcyCount}</b>
            </div>
            <div>
              <span>潜在负债</span>
              <b>{money(potentialLoss)}</b>
            </div>
          </div>

          {mostDefiningChoices.length > 0 && (
            <section className="evidence-list">
              <h2>鉴定依据，不是瞎贴标签</h2>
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

          {statuses.length > 0 && (
            <div className="final-statuses">
              {statuses.map((status) => (
                <span key={status} title={STATUS_META[status].description}>
                  {STATUS_META[status].icon} {STATUS_META[status].name}
                </span>
              ))}
            </div>
          )}

          <div className="result-actions">
            <button type="button" className="primary-cta compact" onClick={copyResult}>
              {copied ? "已复制人格报告 ✓" : "复制人格报告"}
            </button>
            <button type="button" className="secondary-button" onClick={startGame}>
              再被骗一次
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (!currentScenario) return null;

  const choices = currentScenario.choices;
  const isBoss = phase === "boss";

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
        {potentialLoss > 0 && <small>另有潜在负债 {money(potentialLoss)}</small>}
      </section>

      <div className="play-grid">
        <section className={`event-card ${isBoss ? "boss-card" : ""}`}>
          {isBoss && (
            <div className="boss-alert">
              <b>WARNING</b>
              <span>它是根据你前 6 天的弱点来的</span>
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
          <p className="scene-copy">{currentScenario.scene}</p>

          <div className="choice-list" aria-label="请选择你的应对方式">
            {choices.map((choice, index) => (
              <button
                type="button"
                className="choice-button"
                key={choice.label}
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
            <div className={`outcome-panel ${outcome.grade ? `outcome-${outcome.grade}` : ""}`} aria-live="polite">
              <div className="outcome-topline">
                <span>{outcome.delta >= 0 ? "本次进账" : "本次影响"}</span>
                <strong className={outcome.delta >= 0 ? "money-up" : "money-down"}>
                  {signedMoney(outcome.delta)}
                </strong>
              </div>
              <p className="outcome-story">{outcome.result}</p>
              {outcome.notes.map((note) => (
                <p className="modifier-note" key={note}>{note}</p>
              ))}
              <div className="safety-tip">
                <span>反诈提示</span>
                <p>{outcome.tip}</p>
              </div>
              <button type="button" className="continue-button" onClick={continueRun}>
                {isBoss ? "查看我的反诈人格" : eventIndex === 5 ? "接听专属 Boss" : "进入下一天"} →
              </button>
            </div>
          )}
        </section>

        <aside className="run-panel">
          <div className="run-stamp">RUN #{String(history.length + 1).padStart(2, "0")}</div>
          <h2>本局状态</h2>
          {statuses.length === 0 ? (
            <p className="empty-status">你暂时还是一个朴素、完整、没有后遗症的人。</p>
          ) : (
            <div className="status-list" aria-live="polite">
              {statuses.map((status) => (
                <div className="status-item" key={status}>
                  <span>{STATUS_META[status].icon}</span>
                  <div>
                    <b>{STATUS_META[status].name}</b>
                    <small>{STATUS_META[status].description}</small>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="run-rule">
            <b>生存守则</b>
            <p>别急着找正确答案。骗子最爱利用的，往往是你最引以为傲的品质。</p>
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
