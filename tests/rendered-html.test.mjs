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
  const globals = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(html, /<title>孤注一掷<\/title>/);
  assert.match(html, /8 日防骗生存肉鸽/);
  assert.match(html, /孤注一掷/);
  assert.match(html, /别扫，你也过不了第二关/);
  assert.match(html, /cover-main-v2\.jpg/);
  assert.match(html, /领取 ¥100,000/);
  assert.match(html, /class="primary-cta intro-start-button"/);
  assert.match(html, /开始闯关/);
  assert.doesNotMatch(html, /class="intro-shortcut-button (?:day-five-shortcut-button|boss-shortcut-button)"/);
  assert.doesNotMatch(html, /直达第五题视频题|DAY 5|DAY 8/);
  assert.match(globals, /@keyframes intro-start-button-pulse/);
  assert.match(globals, /\.intro-start-button span \{[\s\S]*?font-size: 16px;/);
  assert.match(globals, /\.intro-shortcut-buttons \{[\s\S]*?bottom: max\(18px, env\(safe-area-inset-bottom\)\);[\s\S]*?left: max\(18px, env\(safe-area-inset-left\)\);/);
  assert.doesNotMatch(html, /rules-grid|三类结算人格|1 个专属 Boss/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|Your site is taking shape/i);
});

test("settlement personas distinguish perfect, all-wrong, and mixed clears", async () => {
  const {
    ALL_WRONG_SETTLEMENT_PERSONAS,
    PERFECT_SETTLEMENT_PERSONAS,
    ordinaryChoiceWasCorrect,
    selectSettlementPersona,
    settlementCategory,
  } = await import("../app/settlement-personas.ts");

  assert.equal(
    settlementCategory({ cleared: true, golden: true, completedAnswers: 8, correctAnswers: 8 }),
    "perfect",
  );
  assert.equal(
    settlementCategory({ cleared: true, golden: true, completedAnswers: 8, correctAnswers: 0 }),
    "all-wrong",
  );
  assert.equal(
    settlementCategory({ cleared: true, golden: true, completedAnswers: 8, correctAnswers: 6 }),
    "mixed",
  );
  assert.equal(
    settlementCategory({ cleared: false, golden: false, completedAnswers: 3, correctAnswers: 1 }),
    "all-wrong",
  );

  assert.equal(PERFECT_SETTLEMENT_PERSONAS.length, 10);
  assert.equal(ALL_WRONG_SETTLEMENT_PERSONAS.length, 5);
  assert.ok(PERFECT_SETTLEMENT_PERSONAS.some((persona) => persona.name === "满血守护者"));
  assert.ok(PERFECT_SETTLEMENT_PERSONAS.some((persona) => persona.name === "神级防骗人"));
  assert.ok(ALL_WRONG_SETTLEMENT_PERSONAS.some((persona) => persona.name === "骗子年度最佳客户"));

  const event = {
    choices: [
      { label: "安全核验", delta: 0 },
      { label: "误拒真实机会", delta: 0, falsePositive: true },
      { label: "直接转账", delta: -65_000 },
    ],
  };
  assert.equal(ordinaryChoiceWasCorrect(event, "安全核验"), true);
  assert.equal(ordinaryChoiceWasCorrect(event, "误拒真实机会"), false);
  assert.equal(ordinaryChoiceWasCorrect(event, "直接转账"), false);

  const mixed = selectSettlementPersona({
    cleared: true,
    golden: false,
    completedAnswers: 8,
    correctAnswers: 5,
    balance: 8_000,
    grossLoss: 92_000,
    falsePositives: 0,
    firstChoiceDelta: 0,
    scores: { evidence: 1, social: 0, observe: 1 },
    bossOutcome: "counter",
    signature: "mixed-last-breath",
  });
  assert.equal(mixed.category, "mixed");
  assert.equal(mixed.name, "最后一口气");
});

test("ships the AI Boss flow without exposing a DeepSeek token", async () => {
  const [page, globals, bossRoute, bossNormalizer, envExample, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../app/api/boss/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/boss/generated-boss.ts", import.meta.url), "utf8"),
    readFile(new URL("../.env.example", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(page, /createRun\(\)/);
  assert.match(page, /const GAME_BRAND = "孤注一掷"/);
  assert.equal((page.match(/<p className="mini-brand">\{GAME_BRAND\}<\/p>/g) ?? []).length, 2);
  assert.doesNotMatch(page, /完蛋！我被骗子包围了！|开始被包围/);
  assert.doesNotMatch(page, /非全对通关|通关但不是全对|ANTI-SCAM ENDING|persona-code|persona-title|grade-stamp/);
  assert.match(page, /grossLoss/);
  assert.match(page, /falsePositives/);
  assert.match(page, /eventIndex === 5/);
  assert.match(page, /eventIndex === 6/);
  assert.match(page, /bossGenerationSnapshot\.current = snapshot/);
  assert.match(page, /bossGenerationPersona\.current = personaKey/);
  assert.match(page, /bossLossForOutcome\(\(choice as BossChoice\)\.bossOutcome, balance\)/);
  assert.match(page, /nextBalance <= 0 && eventIndex === 6/);
  assert.match(page, /eventIndex === 5[\s\S]*?!boss[\s\S]*?!bossLoading[\s\S]*?generateAiBoss\(undefined, undefined, true\)/);
  assert.match(page, /history: nextHistory/);
  assert.match(page, /setSceneMarks\(bossGenerationSnapshot\.current\?\.marks \?\? \[\]\)/);
  assert.doesNotMatch(page, /根据你前 6 天的选择生成|系统正在分析前六天|前六天行为快照/);
  assert.doesNotMatch(page, /根据你前 7 天的选择实时生成|分析前七天的选择/);
  assert.match(page, /choiceLock\.current/);
  assert.match(page, /function skipToFifthQuestion\(\)/);
  assert.match(page, /run\.events\.slice\(0, 4\)\.map/);
  assert.match(page, /setEventIndex\(4\)/);
  assert.match(page, /调试用快捷跳转按钮暂时停用/);
  assert.match(page, /fetch\("\/api\/boss"/);
  assert.match(page, /generateAiBoss/);
  assert.match(page, /function chooseVoiceReply\(choice: ResolvedChoice \| BossChoice\)/);
  assert.match(page, /choiceLocked\.current = true;[\s\S]*?onChoose\(choice\)/);
  assert.match(page, /const voiceScenario = event\.voiceScenario/);
  assert.match(page, /const voiceDialogue = activeVoiceScenario\.dialogue/);
  assert.match(page, /const usesSplitAudio = voiceDialogue\.every/);
  assert.match(page, /const initialAudioSrc = voiceDialogue\[0\]\.audioSrc \?\? activeVoiceScenario\.audioSrc/);
  assert.match(page, /const voiceAudioStart = voiceDialogue\[0\]\.start/);
  assert.match(page, /src=\{initialAudioSrc\}/);
  assert.match(page, /onTimeUpdate=\{syncDialogueWithRecording\}/);
  assert.match(page, /onPlay=\{startDialogueSync\}/);
  assert.match(page, /window\.requestAnimationFrame\(updateFromAudioClock\)/);
  assert.match(page, /turn\.text\.slice\(0, activeTurnCharacterCount\)/);
  assert.match(page, /onEnded=\{handleDialogueAudioEnded\}/);
  assert.match(page, /playSplitDialogueTurn\(0, sequence\)/);
  assert.match(page, /playSplitDialogueTurn\(nextTurnIndex, sequence\)/);
  assert.match(page, /audio\.play\(\)\.catch/);
  assert.match(page, /aria-label="通话字幕"/);
  assert.doesNotMatch(page, /双角色通话模拟|用户 · 发给骗子|对方正在等你提供短信验证码/);
  const voiceSceneSource = page.slice(
    page.indexOf("function VoiceCallScene"),
    page.indexOf("function AxisRow"),
  );
  assert.doesNotMatch(voiceSceneSource, /骗子|模拟|演绎|voice-transfer|voice-refuse/);
  assert.doesNotMatch(voiceSceneSource, /prepareDialogue|playDialogueTurn|speechSegments/);
  assert.doesNotMatch(voiceSceneSource, /speechSynthesis|SpeechSynthesisUtterance|choice-speaking|choice-error|正在发送你的语音回复|重新播报/);
  assert.match(page, /const IOS_HOME_APPS = \[/);
  assert.match(page, /label: "微信"/);
  assert.match(page, /label: "抖音"/);
  assert.match(page, /const IOS_DOCK_APPS = \[/);
  assert.match(page, /label: "电话"/);
  assert.match(page, /"question" \| "ringing" \| "playing" \| "decision"/);
  assert.doesNotMatch(voiceSceneSource, /inquiry|continueAfterInquiry|选择一句询问以继续通话/);
  assert.match(page, /setCallStage\(\(stage\) => stage === "question" \? "ringing" : stage\)/);
  assert.match(page, /new Audio\("\/phone-ringtone\.mp3"\)/);
  assert.match(page, /phoneRingtoneRef\.current = ringtone/);
  assert.match(page, /ringtone\.loop = true/);
  assert.match(page, /function stopPhoneRingtone\(\)/);
  assert.match(page, /function startDialogue\(\) \{[\s\S]*?stopPhoneRingtone\(\)/);
  assert.match(page, /className="voice-question-call-layer"/);
  assert.match(page, /aria-label="电话来电出现前的题目选项"/);
  assert.match(globals, /\.voice-question-call-layer \.voice-call-banner \{/);
  assert.match(globals, /\.voice-question-call-layer \.voice-call-banner \{[\s\S]*?background: #0b0b0d;[\s\S]*?color: #fff;/);
  assert.match(globals, /\.voice-question-call-layer \.voice-call-banner strong \{[\s\S]*?color: #fff;/);
  assert.doesNotMatch(page, /133 9348 9218/);
  assert.match(page, /activeVoiceScenario\.phoneNumber/);
  assert.match(page, /activeVoiceScenario\.region/);
  assert.match(page, /className="voice-sim-badge">主号/);
  assert.doesNotMatch(page, /电话 · 来电|陌生号码 · 可能来自北京|010 5628 9137/);
  assert.match(page, /"question" \| "ringing" \| "playing" \| "decision"/);
  assert.match(page, /useState<"question"[\s\S]*?>\("question"\)/);
  assert.match(page, /setVideoStage\(\(stage\) => stage === "question" \? "ringing" : stage\)/);
  assert.match(page, /}, 1_000\);/);
  assert.match(page, /className="video-question-call-layer"/);
  assert.match(page, /className="choice-list video-question-placeholder"/);
  assert.match(page, /videoStage === "question" \|\| videoStage === "ringing"[\s\S]*?const introEvent = event\.introEvent \?\? event/);
  assert.match(page, /aria-label="视频来电打断前的题目选项"[\s\S]*?introEvent\.choices\.map/);
  assert.match(page, /className="wechat-video-banner"/);
  assert.match(page, /aria-label=\{`\$\{activeVideoScenario\.notificationName\}邀请你进行微信视频通话`\}/);
  assert.match(page, /className="wechat-video-answer"[\s\S]*?onClick=\{answerVideo\}/);
  assert.match(page, /if \(videoStage !== "ringing"\) return;[\s\S]*?setVideoStage\("playing"\)/);
  assert.match(page, /new Audio\("\/wechat-video-ringtone\.mp3"\)/);
  assert.match(page, /ringtone\.loop = true/);
  assert.match(page, /ringtoneRef\.current\.pause\(\)/);
  assert.match(page, /className=\{`handheld-video-scene \$\{videoStage\}`\}/);
  assert.match(page, /className="handheld-video-player"/);
  assert.match(page, /className="handheld-video-media"/);
  assert.match(page, /src=\{activeVideoScenario\.videoSrc\}/);
  assert.match(page, /onEnded=\{finishVideo\}/);
  assert.match(page, /activeVideoScenario\.decisionPrompt/);
  assert.doesNotMatch(page, /VIDEO_SCAM_SCRIPT|SpeechSynthesisUtterance/);
  assert.doesNotMatch(page, /魏志昕/);
  assert.doesNotMatch(page, /openVideoPreview|videoStage === "preview"|className="wechat-video-live-ignore"/);
  assert.match(page, /const VIDEO_CHOICE_ORDER = \[[\s\S]*?"video-call-transfer",[\s\S]*?"video-call-refuse",[\s\S]*?"video-call-continue"/);
  assert.match(page, /videoChoices\.map\(\(choice, index\) =>/);
  assert.match(page, /className="handheld-video-decision wechat-reveal"/);
  assert.match(page, /className="choice-list"/);
  assert.doesNotMatch(page, /className="wechat-video-controls"|className="wechat-video-actions connected"/);
  const videoCallSceneSource = page.slice(page.indexOf("function VideoCallScene"), page.indexOf("function SmsMessageScene"));
  assert.doesNotMatch(videoCallSceneSource, /IphoneFrame|video-call-phone|iphone-screen|wechat-video-live/);
  assert.match(videoCallSceneSource, /className="handheld-video-player"[\s\S]*?className="handheld-video-decision wechat-reveal"/);
  assert.doesNotMatch(page, /video-simulated-scene|video-simulation-label|video-subtitle|模拟视频画面|视频播放完毕|点击接听，查看对方的视频请求/);
  assert.match(page, /src=\{message\.imageSrc\}/);
  assert.match(page, /src="\/wechat-user-avatar-v1\.png"/);
  assert.match(page, /function EmailMessageScene/);
  assert.match(page, /setEmailStage\("notification"\)/);
  assert.match(page, /setEmailStage\("detail"\)/);
  assert.match(page, /reducedMotion \? 20 : 2_000/);
  assert.match(page, /const EMAIL_SMS_NOTIFICATION_AUTO_OPEN_MS = 5_000/);
  assert.match(page, /const WECHAT_NOTIFICATION_AUTO_OPEN_MS = 5_000/);
  assert.match(page, /emailStage !== "notification"[\s\S]*?EMAIL_SMS_NOTIFICATION_AUTO_OPEN_MS/);
  assert.match(page, /点击查看 · 5 秒后自动打开/);
  assert.match(page, /onClick=\{\(\) => setEmailStage\("detail"\)\}/);
  assert.match(page, /const email = event\.emailScenario/);
  assert.match(page, /aria-label=\{`打开来自 \$\{email\.senderName\} 的邮件`\}/);
  assert.match(page, /email\.blocks\.map\(\(block, index\) =>/);
  assert.match(page, /block\.type === "fields"/);
  assert.match(page, /block\.type === "ordered-list"/);
  assert.match(page, /block\.type === "link"/);
  assert.match(page, /className="choice-list video-question-placeholder" aria-label="邮件提醒出现前的题目选项"/);
  assert.match(page, /const introEvent = event\.introEvent \?\? event/);
  assert.match(page, /introEvent\.choices\.map/);
  assert.doesNotMatch(page, /先核验发件人身份|打开邮件查看详情|直接点击报名链接/);
  assert.match(page, /className="email-question-notification-layer"/);
  assert.match(page, /id === "email-back"/);
  assert.match(page, /id === "email-link"/);
  assert.match(page, /setSmsStage\("notification"\)/);
  assert.match(page, /setSmsStage\("detail"\)/);
  assert.match(page, /smsStage !== "notification"[\s\S]*?EMAIL_SMS_NOTIFICATION_AUTO_OPEN_MS/);
  assert.match(page, /onClick=\{\(\) => setSmsStage\("detail"\)\}/);
  assert.match(page, /aria-label=\{`打开来自 \$\{smsScenario\.sender\} 的短信`\}/);
  assert.match(page, /className="choice-list video-question-placeholder" aria-label="短信提醒出现前的题目选项"/);
  assert.match(page, /className="email-question-notification-layer sms-question-notification-layer"/);
  assert.match(page, /className="email-notification sms-notification"/);
  assert.match(page, /\{smsScenario\.message\}/);
  assert.match(page, /\{smsScenario\.link\}/);
  assert.match(page, /className="sms-message-footer"/);
  assert.match(globals, /\.email-notification \{/);
  assert.match(globals, /\.notification-open-hint \{/);
  assert.match(globals, /\.email-body-fields \{/);
  assert.match(globals, /\.email-body-list \{/);
  assert.match(globals, /\.email-body-signature \{/);
  assert.match(globals, /\.email-question-notification-layer \{/);
  assert.match(globals, /\.email-question-notification-layer \{[\s\S]*?top: 0;[\s\S]*?align-items: start;[\s\S]*?justify-items: center;/);
  assert.match(globals, /\.sms-notification \{/);
  assert.match(globals, /\.email-detail-scroll \{/);
  assert.match(page, /className="wechat-back-icon"/);
  assert.match(page, /useState<"question" \| "notification" \| "content">\("question"\)/);
  assert.match(page, /entryStage !== "notification"[\s\S]*?WECHAT_NOTIFICATION_AUTO_OPEN_MS/);
  assert.match(page, /onClick=\{\(\) => setEntryStage\("content"\)\}/);
  assert.match(page, /aria-label=\{`打开\$\{scenario\.notificationSender\}发来的微信消息`\}/);
  assert.match(page, /aria-label="微信消息出现前的题目选项"/);
  assert.match(page, /className="email-question-notification-layer wechat-question-notification-layer"/);
  assert.match(globals, /\.wechat-notification-icon \{/);
  assert.match(page, /className="wechat-more-icon"/);
  assert.match(page, /className="wechat-transfer-summary"/);
  assert.match(page, /"wechat-small-transfer"/);
  assert.match(page, /className="wechat-decision-options"/);
  assert.match(page, /className="wechat-input-mic-v2"/);
  assert.match(page, /thread\.scrollTo\(\{ top: thread\.scrollHeight/);
  assert.match(page, /function StreamedChatText/);
  assert.match(page, /event\.wechatScenario/);
  assert.match(page, /openingMessages\.slice\(0, stage >= 4 \? openingMessages\.length : openingVisibleCount\)/);
  assert.match(page, /beforeMessages\.slice\(0, stage >= 3 \? beforeMessages\.length : beforeVisibleCount\)/);
  assert.match(page, /closingMessages\.slice\(0, stage >= 4 \? closingMessages\.length : closingVisibleCount\)/);
  assert.match(page, /message\.kind === "image"/);
  assert.match(page, /message\.kind === "outgoing"/);
  assert.match(page, /const evidenceMessage = scenario\.evidence/);
  assert.match(page, /scenario\.replyOptions\.map/);
  assert.match(page, /aria-label="请选择一句回复以继续对话"/);
  assert.match(page, /onClick=\{\(\) => chooseSkepticalReply\(reply\.text\)\}/);
  assert.match(page, /setSelectedReply\(reply\)[\s\S]*?onAdvanceStage\(1\)/);
  assert.match(page, /function wechatReadingDelay/);
  assert.match(page, /const WECHAT_READING_DELAY_REDUCTION_MS = 500/);
  assert.match(page, /return Math\.max\(20, delay - WECHAT_READING_DELAY_REDUCTION_MS\)/);
  assert.match(page, /characterCount \* 65/);
  assert.match(page, /setOpeningVisibleCount/);
  assert.match(page, /setOpeningReady\(true\)/);
  assert.match(page, /setBeforeVisibleCount/);
  assert.match(page, /setClosingVisibleCount/);
  assert.match(page, /onAdvanceStage\(3\)/);
  assert.match(page, /onAdvanceStage\(4\)/);
  assert.doesNotMatch(page, /stage === 2 \? 3 : stage === 3 \? 4/);
  assert.doesNotMatch(page, /const WECHAT_USER_REPLY|stage === 0 \? 1/);
  assert.match(page, /text\.slice\(0, visibleLength\)/);
  assert.match(page, /const punctuationPause = \/\[，。！？；：\]\//);
  assert.match(globals, /\.wechat-stream-cursor \{/);
  assert.match(globals, /\.wechat-reply-gate > div \{[\s\S]*?grid-template-columns: 1fr;/);
  assert.match(globals, /\.wechat-contact-avatar\.wechat-scenario-avatar \{/);
  assert.match(globals, /\.wechat-message-sender \{/);
  assert.match(globals, /\.wechat-input-mic-v2 > i \{/);
  assert.match(globals, /\.wechat-face-icon::before \{/);
  assert.doesNotMatch(page, /模拟证件照|照片与证件均可能被盗用|对方正在通过新设备登录/);
  assert.match(globals, /\.voice-dialogue-log \{[\s\S]*?height: 220px;/);
  assert.match(globals, /\.voice-waveform\.stopped \+ \.voice-dialogue-log \{[\s\S]*?max-height: 220px;/);
  assert.match(globals, /\.voice-home-grid \{/);
  assert.match(globals, /\.voice-ios-dock \{/);
  assert.match(globals, /\.voice-app-calendar \{/);
  assert.match(globals, /\.voice-call-banner \{[\s\S]*?border-radius: 31px;/);
  assert.match(globals, /\.voice-sim-badge \{/);
  assert.match(globals, /\.voice-decline-preview > i,[\s\S]*?clip-path: path\(/);
  assert.match(globals, /\.voice-decline-preview > i \{[\s\S]*?transform: rotate\(135deg\);/);
  assert.match(globals, /\.voice-answer-button > span > i \{[\s\S]*?transform: rotate\(0deg\);/);
  assert.match(globals, /"avatar caller caller caller"[\s\S]*?"ignore ignore decline answer"/);
  assert.match(globals, /\.video-question-stage \{/);
  assert.match(globals, /\.video-question-call-layer \{/);
  assert.match(globals, /\.video-question-call-layer \{[\s\S]*?top: 0;[\s\S]*?align-items: start;[\s\S]*?justify-items: center;/);
  assert.match(globals, /\.voice-question-call-layer \{[\s\S]*?top: 0;[\s\S]*?align-items: start;[\s\S]*?justify-items: center;/);
  assert.match(globals, /\.handheld-video-scene \{/);
  assert.match(globals, /\.handheld-video-media \{[\s\S]*?object-fit: contain;/);
  assert.match(globals, /\.handheld-video-decision \{[\s\S]*?position: absolute;[\s\S]*?bottom: 0;/);
  assert.match(globals, /\.handheld-video-decision \.choice-list \{[\s\S]*?grid-template-columns: 1fr;/);
  assert.match(globals, /\.wechat-contact-avatar > img,[\s\S]*?object-fit: cover;/);
  assert.match(globals, /\.wechat-id-photo > img \{[\s\S]*?object-fit: cover;/);
  assert.match(globals, /\.wechat-decision > \.wechat-transfer-summary \{/);
  assert.match(globals, /\.wechat-decision > \.wechat-decision-options \{[\s\S]*?grid-template-columns: 1fr;/);
  assert.doesNotMatch(page, /createBoss/);
  assert.match(bossRoute, /https:\/\/api\.deepseek\.com\/chat\/completions/);
  assert.match(bossRoute, /response_format: \{ type: "json_object" \}/);
  assert.match(bossRoute, /process\.env\.DEEPSEEK_API_KEY/);
  assert.match(bossRoute, /raw\.history\.slice\(0, 6\)/);
  assert.match(bossRoute, /finiteNumber\(item\.day, 1, 1, 6\)/);
  assert.match(bossRoute, /请根据玩家前六天真实表现/);
  assert.doesNotMatch(bossRoute, /请根据玩家前七天真实表现|raw\.history\.slice\(-7\)/);
  assert.match(bossRoute, /normalizeWithSingleRepair/);
  assert.match(bossRoute, /repairAttempt \? 0\.2 : 0\.65/);
  assert.match(bossNormalizer, /repairMissingChoiceTips/);
  assert.match(bossNormalizer, /sceneType: "boss"/);
  assert.match(envExample, /^DEEPSEEK_API_KEY=\s*$/m);
  assert.doesNotMatch(envExample, /sk-[a-zA-Z0-9]/);
  assert.doesNotMatch(page, /familyWatch|rescueUsed|potentialLoss|applyStatusModifiers/);
  assert.doesNotMatch(page, /本局印记|获得本局印记|生存守则|run-panel|final-statuses/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);

  await access(new URL("../public/cover_8_days.png", import.meta.url));
  await access(new URL("../public/cover-main-v2.jpg", import.meta.url));
  await access(new URL("../public/speech.mp3", import.meta.url));
  await access(new URL("../public/embassy-call-1.mp3", import.meta.url));
  await access(new URL("../public/embassy-call-2.mp3", import.meta.url));
  await access(new URL("../public/embassy-call-3.mp3", import.meta.url));
  await access(new URL("../public/flight-refund-1.mp3", import.meta.url));
  await access(new URL("../public/flight-refund-2.mp3", import.meta.url));
  await access(new URL("../public/flight-refund-3.mp3", import.meta.url));
  await access(new URL("../public/wechat-video-ringtone.mp3", import.meta.url));
  await access(new URL("../public/phone-ringtone.mp3", import.meta.url));
  await access(new URL("../public/fake-clinic-gold-1.mp3", import.meta.url));
  await access(new URL("../public/fake-clinic-gold-2.mp3", import.meta.url));
  await access(new URL("../public/fake-clinic-gold-3.mp3", import.meta.url));
  await access(new URL("../public/flight-change-compensation-1.mp3", import.meta.url));
  await access(new URL("../public/flight-change-compensation-2.mp3", import.meta.url));
  await access(new URL("../public/flight-change-compensation-3.mp3", import.meta.url));
  await access(new URL("../public/admission-scam-1.mp3", import.meta.url));
  await access(new URL("../public/admission-scam-2.mp3", import.meta.url));
  await access(new URL("../public/admission-scam-3.mp3", import.meta.url));
  await access(new URL("../public/thailand-embassy-isolation-1.mp3", import.meta.url));
  await access(new URL("../public/thailand-embassy-isolation-2.mp3", import.meta.url));
  await access(new URL("../public/thailand-embassy-isolation-3.mp3", import.meta.url));
  await access(new URL("../public/wechat-concert-selfie-id-v1.png", import.meta.url));
  await access(new URL("../public/wechat-flight-selfie-id-v1.png", import.meta.url));
  await access(new URL("../public/wechat-game-gift-selfie-id-v1.png", import.meta.url));
  await access(new URL("../public/wechat-money-laundering-selfie-id-v1.png", import.meta.url));
  await access(new URL("../public/wechat-dating-refund-selfie-id-v1.png", import.meta.url));
  await access(new URL("../public/wechat-overseas-job-selfie-id-v1.png", import.meta.url));
  await access(new URL("../public/wechat-user-avatar-v1.png", import.meta.url));
  await access(new URL("../public/video-call-background-v1.png", import.meta.url));
  await access(new URL("../public/video-fake-cousin-urgent-submit-v1.mp4", import.meta.url));
  await access(new URL("../public/video-fake-overseas-recruitment-v1.mp4", import.meta.url));
  await access(new URL("../public/video-dating-brush-order-v1.mp4", import.meta.url));
  await access(new URL("../public/video-minor-game-benefit-v1.mp4", import.meta.url));
  await access(new URL("../public/video-ai-son-urgent-subscription-v1.mp4", import.meta.url));
  await access(new URL("../public/video-ai-laozhou-hospital-loan-v1.mp4", import.meta.url));
  await assert.rejects(access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)));
});

test("run generation obeys truth, scene-type, gray-event, golden-seed, and loss invariants", async () => {
  const { EMAIL_PHISHING_TEMPLATES, EMAIL_SCENARIO_LIBRARY, EVENT_TEMPLATES, PERSONAS, SCENE_TYPE_LABELS, SMS_SCENARIO_LIBRARY, VIDEO_SCENARIO_LIBRARY, VOICE_SCENARIO_LIBRARY, WECHAT_SCENARIO_LIBRARY, createRun } = await import(
    new URL("../app/game-data.ts", import.meta.url)
  );

  assert.equal(EVENT_TEMPLATES.length, 12);
  assert.equal(EMAIL_SCENARIO_LIBRARY.length, 7);
  assert.equal(EMAIL_PHISHING_TEMPLATES.length, EMAIL_SCENARIO_LIBRARY.length);
  assert.equal(new Set(EMAIL_SCENARIO_LIBRARY.map((scenario) => scenario.id)).size, 7);
  assert.deepEqual(
    EMAIL_SCENARIO_LIBRARY.map((scenario) => scenario.id).sort(),
    [
      "confidential-project-upload",
      "course-registration",
      "enterprise-account-login",
      "family-kidnapping",
      "recruitment-verification",
      "supplier-payment-account",
      "threat-extortion",
    ],
  );
  assert.ok(EMAIL_SCENARIO_LIBRARY.every((scenario) => scenario.blocks.some((block) => block.type === "link")));
  assert.equal(SMS_SCENARIO_LIBRARY.length, 6);
  assert.equal(SMS_SCENARIO_LIBRARY.filter((scenario) => scenario.category === "金融").length, 4);
  assert.equal(SMS_SCENARIO_LIBRARY.filter((scenario) => scenario.category === "个人信息").length, 2);
  assert.equal(new Set(SMS_SCENARIO_LIBRARY.map((scenario) => scenario.id)).size, 6);
  assert.equal(VIDEO_SCENARIO_LIBRARY.length, 6);
  assert.deepEqual(
    VIDEO_SCENARIO_LIBRARY.map((scenario) => scenario.id).sort(),
    ["ai-laozhou-hospital-loan-video", "ai-son-urgent-subscription-video", "dating-traffic-brush-order-video", "fake-cousin-urgent-submit", "fake-overseas-recruitment-video", "minor-game-benefit-inducement-video"],
  );
  const cousinVideoScenario = VIDEO_SCENARIO_LIBRARY.find((scenario) => scenario.id === "fake-cousin-urgent-submit");
  assert.ok(cousinVideoScenario);
  assert.equal(cousinVideoScenario.videoSrc, "/video-fake-cousin-urgent-submit-v1.mp4");
  assert.equal(cousinVideoScenario.durationSeconds, 15.07);
  const overseasRecruitmentVideoScenario = VIDEO_SCENARIO_LIBRARY.find((scenario) => scenario.id === "fake-overseas-recruitment-video");
  assert.ok(overseasRecruitmentVideoScenario);
  assert.equal(overseasRecruitmentVideoScenario.videoSrc, "/video-fake-overseas-recruitment-v1.mp4");
  assert.equal(overseasRecruitmentVideoScenario.durationSeconds, 15.07);
  assert.deepEqual(
    overseasRecruitmentVideoScenario.choices.map((choice) => choice.label),
    ["立即发送护照照片", "先支付保证金锁定岗位", "暂停沟通，通过官方渠道核验公司与招聘资质"],
  );
  assert.deepEqual(overseasRecruitmentVideoScenario.choices.map((choice) => choice.delta), [-30_000, -20_000, 0]);
  const datingBrushOrderVideoScenario = VIDEO_SCENARIO_LIBRARY.find((scenario) => scenario.id === "dating-traffic-brush-order-video");
  assert.ok(datingBrushOrderVideoScenario);
  assert.equal(datingBrushOrderVideoScenario.videoSrc, "/video-dating-brush-order-v1.mp4");
  assert.equal(datingBrushOrderVideoScenario.durationSeconds, 15.07);
  assert.deepEqual(
    datingBrushOrderVideoScenario.choices.map((choice) => choice.label),
    ["看到刚才确实有收益，顺着提示再尝试一次", "兴奋之余仍有怀疑，换个正规渠道确认是否可靠", "察觉情况不对，立即退出并停止后续操作"],
  );
  assert.deepEqual(datingBrushOrderVideoScenario.choices.map((choice) => choice.delta), [-18_000, 0, 0]);
  const minorGameBenefitVideoScenario = VIDEO_SCENARIO_LIBRARY.find((scenario) => scenario.id === "minor-game-benefit-inducement-video");
  assert.ok(minorGameBenefitVideoScenario);
  assert.equal(minorGameBenefitVideoScenario.videoSrc, "/video-minor-game-benefit-v1.mp4");
  assert.equal(minorGameBenefitVideoScenario.durationSeconds, 15.07);
  assert.deepEqual(
    minorGameBenefitVideoScenario.choices.map((choice) => choice.label),
    ["按提示继续操作", "停下来核实情况", "立即结束通话"],
  );
  assert.deepEqual(minorGameBenefitVideoScenario.choices.map((choice) => choice.delta), [-50_000, 0, 0]);
  const aiSonVideoScenario = VIDEO_SCENARIO_LIBRARY.find((scenario) => scenario.id === "ai-son-urgent-subscription-video");
  assert.ok(aiSonVideoScenario);
  assert.equal(aiSonVideoScenario.videoSrc, "/video-ai-son-urgent-subscription-v1.mp4");
  assert.equal(aiSonVideoScenario.durationSeconds, 15.07);
  assert.deepEqual(
    aiSonVideoScenario.choices.map((choice) => choice.label),
    [
      "视频里是清清楚楚的儿子本人，又主动打了视频过来——先转了吧，别耽误他的机会",
      "银行卡的名字不是儿子的，他今天的说话方式也不太对——先打个电话问问再说",
      "他可能真的急着用钱，但我再问一句具体情况，等他回我了再操作",
    ],
  );
  assert.deepEqual(aiSonVideoScenario.choices.map((choice) => choice.delta), [-65_000, 0, -20_000]);
  const aiLaozhouVideoScenario = VIDEO_SCENARIO_LIBRARY.find((scenario) => scenario.id === "ai-laozhou-hospital-loan-video");
  assert.ok(aiLaozhouVideoScenario);
  assert.equal(aiLaozhouVideoScenario.videoSrc, "/video-ai-laozhou-hospital-loan-v1.mp4");
  assert.equal(aiLaozhouVideoScenario.durationSeconds, 15.07);
  assert.deepEqual(
    aiLaozhouVideoScenario.choices.map((choice) => choice.label),
    ["十年交情，应该不会有假", "刚才那一瞬间，似乎有些不对", "这件急事，也许该让另一个熟人知道"],
  );
  assert.deepEqual(aiLaozhouVideoScenario.choices.map((choice) => choice.delta), [-50_000, 0, 0]);
  assert.equal(WECHAT_SCENARIO_LIBRARY.length, 6);
  assert.deepEqual(
    WECHAT_SCENARIO_LIBRARY.map((scenario) => scenario.id).sort(),
    ["concert-eticket-resale", "cross-border-flight-payment", "dating-verification-rebate", "free-game-gift-screen-sharing", "overseas-high-salary-recruitment", "overseas-student-money-laundering-gold"],
  );
  assert.equal(WECHAT_SCENARIO_LIBRARY[0].id, "cross-border-flight-payment");
  assert.equal(WECHAT_SCENARIO_LIBRARY[0].openingMessages.length, 4);
  assert.equal(WECHAT_SCENARIO_LIBRARY[0].replyOptions.length, 3);
  assert.equal(WECHAT_SCENARIO_LIBRARY[0].followupBeforeEvidence.length, 2);
  assert.equal(WECHAT_SCENARIO_LIBRARY[0].followupAfterEvidence.length, 2);
  assert.equal(WECHAT_SCENARIO_LIBRARY[0].choices.length, 3);
  assert.equal(WECHAT_SCENARIO_LIBRARY[0].evidence.imageSrc, "/wechat-flight-selfie-id-v1.png");
  assert.equal(WECHAT_SCENARIO_LIBRARY[0].evidence.imageAspect, "portrait");
  const concertScenario = WECHAT_SCENARIO_LIBRARY.find((scenario) => scenario.id === "concert-eticket-resale");
  assert.ok(concertScenario);
  assert.equal(concertScenario.replyOptions.length, 3);
  assert.equal(concertScenario.choices.length, 3);
  assert.ok(concertScenario.openingMessages.some((message) => message.kind === "image"));
  assert.ok(concertScenario.openingMessages.some((message) => message.kind === "outgoing"));
  const concertSelfie = concertScenario.openingMessages.find((message) => message.id === "seller-id-photo");
  assert.equal(concertSelfie.imageSrc, "/wechat-concert-selfie-id-v1.png");
  assert.equal(concertSelfie.imageAspect, "portrait");
  assert.deepEqual(
    concertScenario.choices.map((choice) => choice.delta).sort((left, right) => left - right),
    [-3_000, -1_000, 0],
  );
  const gameGiftScenario = WECHAT_SCENARIO_LIBRARY.find((scenario) => scenario.id === "free-game-gift-screen-sharing");
  assert.ok(gameGiftScenario);
  assert.equal(gameGiftScenario.replyOptions.length, 3);
  assert.equal(gameGiftScenario.choices.length, 3);
  assert.ok(gameGiftScenario.openingMessages.some((message) => message.kind === "image"));
  assert.ok(gameGiftScenario.openingMessages.some((message) => message.kind === "outgoing"));
  const gameGiftSelfie = gameGiftScenario.openingMessages.find((message) => message.id === "fake-service-id-photo");
  assert.equal(gameGiftSelfie.imageSrc, "/wechat-game-gift-selfie-id-v1.png");
  assert.equal(gameGiftSelfie.imageAspect, "portrait");
  assert.deepEqual(
    gameGiftScenario.replyOptions.map((reply) => reply.text),
    ["需要怎么验证？", "验证以后马上能领礼包吗？", "为什么一定要用家长的手机？"],
  );
  assert.deepEqual(
    gameGiftScenario.choices.map((choice) => choice.label),
    ["开启共享并告知支付密码", "只开启屏幕共享，不说密码", "拒绝操作并立即告诉家长"],
  );
  assert.deepEqual(gameGiftScenario.choices.map((choice) => choice.delta), [-10_000, -5_000, 0]);
  const moneyLaunderingScenario = WECHAT_SCENARIO_LIBRARY.find((scenario) => scenario.id === "overseas-student-money-laundering-gold");
  assert.ok(moneyLaunderingScenario);
  assert.equal(moneyLaunderingScenario.replyOptions.length, 3);
  assert.equal(moneyLaunderingScenario.choices.length, 3);
  const moneyLaunderingSelfie = moneyLaunderingScenario.openingMessages.find((message) => message.id === "health-worker-id-photo");
  assert.equal(moneyLaunderingSelfie.imageSrc, "/wechat-money-laundering-selfie-id-v1.png");
  assert.equal(moneyLaunderingSelfie.imageAspect, "portrait");
  assert.deepEqual(
    moneyLaunderingScenario.replyOptions.map((reply) => reply.text),
    ["我的个人信息涉及什么案件？", "为什么警方会调查我的手机号码？", "我要怎么证明这件事与我无关？"],
  );
  assert.deepEqual(
    moneyLaunderingScenario.choices.map((choice) => choice.label),
    ["购买并交付全部黄金", "先交部分黄金接受核验", "停止联系并独立报警"],
  );
  assert.deepEqual(moneyLaunderingScenario.choices.map((choice) => choice.delta), [-1_480_000, -200_000, 0]);
  const datingRebateScenario = WECHAT_SCENARIO_LIBRARY.find((scenario) => scenario.id === "dating-verification-rebate");
  assert.ok(datingRebateScenario);
  assert.equal(datingRebateScenario.replyOptions.length, 3);
  assert.equal(datingRebateScenario.choices.length, 3);
  const datingRebateSelfie = datingRebateScenario.openingMessages.find((message) => message.id === "dating-service-id-photo");
  assert.equal(datingRebateSelfie.imageSrc, "/wechat-dating-refund-selfie-id-v1.png");
  assert.equal(datingRebateSelfie.imageAspect, "portrait");
  assert.deepEqual(
    datingRebateScenario.replyOptions.map((reply) => reply.text),
    ["三步认证分别要做什么？", "完成认证后真的能获得联系方式吗？", "认证支付的钱会全部返还吗？"],
  );
  assert.deepEqual(
    datingRebateScenario.choices.map((choice) => choice.label),
    ["相信“数据修复”，继续完成全部任务", "只支付18,000元“修复费”", "停止支付并立即报警"],
  );
  assert.deepEqual(datingRebateScenario.choices.map((choice) => choice.delta), [-148_741.54, -18_000, 0]);
  const overseasJobScenario = WECHAT_SCENARIO_LIBRARY.find((scenario) => scenario.id === "overseas-high-salary-recruitment");
  assert.ok(overseasJobScenario);
  assert.equal(overseasJobScenario.replyOptions.length, 3);
  assert.equal(overseasJobScenario.choices.length, 3);
  const overseasJobSelfie = overseasJobScenario.openingMessages.find((message) => message.id === "recruiter-id-photo");
  assert.equal(overseasJobSelfie.imageSrc, "/wechat-overseas-job-selfie-id-v1.png");
  assert.equal(overseasJobSelfie.imageAspect, "portrait");
  assert.deepEqual(
    overseasJobScenario.replyOptions.map((reply) => reply.text),
    ["公司具体在哪里，能查到名称和地址吗？", "有正式劳动合同和工作许可吗？", "机票、签证和住宿怎么安排？"],
  );
  assert.deepEqual(
    overseasJobScenario.choices.map((choice) => choice.label),
    ["发送护照并按安排出境", "暂不出境，先支付岗位保证金", "拒绝私下招聘并独立核验"],
  );
  assert.deepEqual(overseasJobScenario.choices.map((choice) => choice.delta), [-70_000, -20_000, 0]);
  assert.equal(VOICE_SCENARIO_LIBRARY.length, 7);
  assert.deepEqual(
    VOICE_SCENARIO_LIBRARY.map((scenario) => scenario.id).sort(),
    ["fake-clinic-police-gold", "flight-change-compensation", "flight-refund-loan-verification", "forged-embassy-call", "forged-thailand-embassy-isolation", "membership-verification-code", "student-data-leak-admission"],
  );
  const membershipScenario = VOICE_SCENARIO_LIBRARY.find((scenario) => scenario.id === "membership-verification-code");
  assert.ok(membershipScenario);
  assert.equal(membershipScenario.enabled, false);
  const selectableVoiceScenarios = VOICE_SCENARIO_LIBRARY.filter((scenario) => scenario.enabled !== false);
  assert.deepEqual(
    selectableVoiceScenarios.map((scenario) => scenario.id).sort(),
    ["fake-clinic-police-gold", "flight-change-compensation", "flight-refund-loan-verification", "forged-embassy-call", "forged-thailand-embassy-isolation", "student-data-leak-admission"],
  );
  const embassyScenario = VOICE_SCENARIO_LIBRARY.find((scenario) => scenario.id === "forged-embassy-call");
  assert.ok(embassyScenario);
  assert.equal(embassyScenario.dialogue.length, 3);
  assert.deepEqual(
    embassyScenario.dialogue.map((turn) => turn.audioSrc),
    ["/embassy-call-1.mp3", "/embassy-call-2.mp3", "/embassy-call-3.mp3"],
  );
  assert.deepEqual(
    embassyScenario.dialogue.map((turn) => turn.end),
    [4.86, 1.91, 3.19],
  );
  assert.equal(embassyScenario.dialogue[1].text, "我的护照涉及什么案件？");
  assert.equal(embassyScenario.choices.length, 3);
  assert.deepEqual(
    embassyScenario.choices.map((choice) => choice.delta).sort((left, right) => left - right),
    [-50_000, -12_000, 0],
  );
  const flightRefundScenario = VOICE_SCENARIO_LIBRARY.find((scenario) => scenario.id === "flight-refund-loan-verification");
  assert.ok(flightRefundScenario);
  assert.equal(flightRefundScenario.dialogue.length, 3);
  assert.deepEqual(
    flightRefundScenario.dialogue.map((turn) => turn.audioSrc),
    ["/flight-refund-1.mp3", "/flight-refund-2.mp3", "/flight-refund-3.mp3"],
  );
  assert.deepEqual(
    flightRefundScenario.dialogue.map((turn) => turn.end),
    [6.79, 2.19, 16.3],
  );
  assert.equal(flightRefundScenario.dialogue[1].text, "那我怎么办理改签和赔付？");
  assert.deepEqual(
    flightRefundScenario.choices.map((choice) => choice.label),
    ["配合核验并开启屏幕共享", "填写信息验资，但拒绝屏幕共享", "暂缓操作并自行官方核查"],
  );
  assert.deepEqual(flightRefundScenario.choices.map((choice) => choice.delta), [-12_000, -2_000, 0]);
  const fakeClinicScenario = VOICE_SCENARIO_LIBRARY.find((scenario) => scenario.id === "fake-clinic-police-gold");
  assert.ok(fakeClinicScenario);
  assert.equal(fakeClinicScenario.dialogue.length, 3);
  assert.deepEqual(
    fakeClinicScenario.dialogue.map((turn) => turn.audioSrc),
    ["/fake-clinic-gold-1.mp3", "/fake-clinic-gold-2.mp3", "/fake-clinic-gold-3.mp3"],
  );
  assert.deepEqual(
    fakeClinicScenario.dialogue.map((turn) => turn.end),
    [4.57, 2.74, 5.17],
  );
  assert.equal(fakeClinicScenario.dialogue[1].text, "我没去过那里，怎么会有接触史？");
  assert.deepEqual(
    fakeClinicScenario.choices.map((choice) => choice.label),
    ["配合购买黄金交付", "接受视频监视并提供信息", "挂断并主动核实"],
  );
  assert.deepEqual(fakeClinicScenario.choices.map((choice) => choice.delta), [-1_480_000, -1_800_000, 0]);
  const flightChangeScenario = VOICE_SCENARIO_LIBRARY.find((scenario) => scenario.id === "flight-change-compensation");
  assert.ok(flightChangeScenario);
  assert.equal(flightChangeScenario.dialogue.length, 3);
  assert.deepEqual(
    flightChangeScenario.dialogue.map((turn) => turn.audioSrc),
    ["/flight-change-compensation-1.mp3", "/flight-change-compensation-2.mp3", "/flight-change-compensation-3.mp3"],
  );
  assert.deepEqual(
    flightChangeScenario.dialogue.map((turn) => turn.end),
    [16.09, 1.23, 5.36],
  );
  assert.equal(flightChangeScenario.dialogue[1].text, "这个赔偿怎么领？");
  assert.deepEqual(
    flightChangeScenario.choices.map((choice) => choice.label),
    ["按指示操作支付宝“收款”", "下载指定APP并输入房间号", "挂断并主动核实"],
  );
  assert.deepEqual(flightChangeScenario.choices.map((choice) => choice.delta), [-8_000, -3_000, 0]);
  const admissionScenario = VOICE_SCENARIO_LIBRARY.find((scenario) => scenario.id === "student-data-leak-admission");
  assert.ok(admissionScenario);
  assert.equal(admissionScenario.dialogue.length, 3);
  assert.deepEqual(
    admissionScenario.dialogue.map((turn) => turn.audioSrc),
    ["/admission-scam-1.mp3", "/admission-scam-2.mp3", "/admission-scam-3.mp3"],
  );
  assert.deepEqual(
    admissionScenario.dialogue.map((turn) => turn.end),
    [8.86, 1.57, 8.88],
  );
  assert.equal(admissionScenario.dialogue[1].text, "真的有补录名额吗？需要什么条件？");
  assert.deepEqual(
    admissionScenario.choices.map((choice) => choice.label),
    ["信任报名 + 全额预交锁定费", "半信半疑 + 小额试探缴费", "暂缓沟通 + 官方渠道核实"],
  );
  assert.deepEqual(admissionScenario.choices.map((choice) => choice.delta), [-15_000, -6_000, 0]);
  const thailandEmbassyScenario = VOICE_SCENARIO_LIBRARY.find((scenario) => scenario.id === "forged-thailand-embassy-isolation");
  assert.ok(thailandEmbassyScenario);
  assert.equal(thailandEmbassyScenario.country, "泰国");
  assert.equal(thailandEmbassyScenario.dialogue.length, 3);
  assert.deepEqual(
    thailandEmbassyScenario.dialogue.map((turn) => turn.audioSrc),
    ["/thailand-embassy-isolation-1.mp3", "/thailand-embassy-isolation-2.mp3", "/thailand-embassy-isolation-3.mp3"],
  );
  assert.deepEqual(thailandEmbassyScenario.dialogue.map((turn) => turn.end), [4.83, 1.85, 3.74]);
  assert.equal(thailandEmbassyScenario.dialogue[1].text, "我的护照涉及什么案件？");
  assert.deepEqual(
    thailandEmbassyScenario.choices.map((choice) => choice.label),
    ["缴纳保证金", "配合“使馆核查”，提供银行信息", "切断联系、独自应对", "挂断并主动核实"],
  );
  assert.deepEqual(thailandEmbassyScenario.choices.map((choice) => choice.delta), [-5_000, -12_000, -100_000, 0]);
  assert.deepEqual(Object.keys(SCENE_TYPE_LABELS), ["choice", "video", "audio", "chat", "sms", "email", "boss"]);
  assert.deepEqual(Object.keys(PERSONAS).sort(), ["EDC", "EDO", "ESC", "ESO", "IDC", "IDO", "ISC", "ISO"]);

  const rng = makeRng();
  const samples = 4_000;
  let golden = 0;
  const genuineCounts = { 1: 0 };
  const grayCounts = { 0: 0, 1: 0 };
  const sampledEmailScenarioIds = new Set();
  const sampledSmsScenarioIds = new Set();
  const sampledWechatScenarioIds = new Set();
  const sampledVoiceScenarioIds = new Set();
  const expectedSceneTypes = ["email", "sms", "chat", "audio", "video", "choice", "video"];
  const fixedSceneIndexes = [0, 1, 2, 3, 4, 6];

  for (let sample = 0; sample < samples; sample += 1) {
    const run = createRun(rng);
    assert.equal(run.events.length, 7);
    assert.deepEqual(run.events.map((event) => event.sceneType), expectedSceneTypes);
    assert.equal(run.genuineCount, 1);
    assert.ok(run.grayCount === 0 || run.grayCount === 1);
    assert.equal(run.events.filter((event) => event.truthKind === "genuine").length, run.genuineCount);
    assert.equal(run.events.filter((event) => event.isGray).length, run.grayCount);
    assert.match(run.events[0].id, /^email-/);
    assert.ok(run.events[0].emailScenario);
    assert.ok(EMAIL_SCENARIO_LIBRARY.some((scenario) => scenario.id === run.events[0].emailScenario.id));
    sampledEmailScenarioIds.add(run.events[0].emailScenario.id);
    assert.ok(run.events[0].introEvent);
    assert.equal(run.events[0].introEvent.sceneType, "choice");
    assert.equal(run.events[0].introEvent.choices.length, 3);
    assert.ok(EVENT_TEMPLATES.some((template) => template.id === run.events[0].introEvent.id));
    assert.notEqual(run.events[0].introEvent.id, run.events[5].id);
    assert.equal(run.events[1].id, "sms-phishing");
    assert.ok(run.events[1].smsScenario);
    assert.ok(SMS_SCENARIO_LIBRARY.some((scenario) => scenario.id === run.events[1].smsScenario.id));
    sampledSmsScenarioIds.add(run.events[1].smsScenario.id);
    assert.ok(run.events[1].introEvent);
    assert.equal(run.events[1].introEvent.sceneType, "choice");
    assert.equal(run.events[1].introEvent.choices.length, 3);
    assert.ok(EVENT_TEMPLATES.some((template) => template.id === run.events[1].introEvent.id));
    assert.notEqual(run.events[1].introEvent.id, run.events[0].introEvent.id);
    assert.notEqual(run.events[1].introEvent.id, run.events[5].id);
    assert.equal(run.events[2].id, "wechat-scam");
    assert.ok(run.events[2].wechatScenario);
    assert.ok(WECHAT_SCENARIO_LIBRARY.some((scenario) => scenario.id === run.events[2].wechatScenario.id));
    sampledWechatScenarioIds.add(run.events[2].wechatScenario.id);
    assert.equal(run.events[2].title, run.events[2].wechatScenario.title);
    assert.equal(run.events[2].truthLabel, run.events[2].wechatScenario.truthLabel);
    assert.ok(run.events[2].introEvent);
    assert.equal(run.events[2].introEvent.sceneType, "choice");
    assert.equal(run.events[2].introEvent.choices.length, 3);
    assert.ok(EVENT_TEMPLATES.some((template) => template.id === run.events[2].introEvent.id));
    assert.deepEqual(
      run.events[2].choices.map((choice) => choice.id).sort(),
      ["wechat-refuse", "wechat-small-transfer", "wechat-transfer"].sort(),
    );
    assert.equal(run.events[3].id, "voice-call-scam");
    assert.ok(run.events[3].voiceScenario);
    assert.ok(VOICE_SCENARIO_LIBRARY.some((scenario) => scenario.id === run.events[3].voiceScenario.id && scenario.enabled !== false));
    assert.notEqual(run.events[3].voiceScenario.id, "membership-verification-code");
    sampledVoiceScenarioIds.add(run.events[3].voiceScenario.id);
    assert.equal(run.events[3].title, run.events[3].voiceScenario.title);
    assert.equal(run.events[3].truthLabel, run.events[3].voiceScenario.truthLabel);
    assert.deepEqual(
      run.events[3].choices.map((choice) => choice.id).sort(),
      run.events[3].voiceScenario.choices.map((choice) => choice.id).sort(),
    );
    assert.ok(run.events[3].introEvent);
    assert.equal(run.events[3].introEvent.sceneType, "choice");
    assert.equal(run.events[3].introEvent.choices.length, 3);
    assert.ok(EVENT_TEMPLATES.some((template) => template.id === run.events[3].introEvent.id));
    assert.notEqual(run.events[3].introEvent.id, run.events[0].introEvent.id);
    assert.notEqual(run.events[3].introEvent.id, run.events[1].introEvent.id);
    assert.notEqual(run.events[3].introEvent.id, run.events[5].id);
    assert.equal(run.events[4].id, "video-call-scam");
    assert.ok(run.events[4].videoScenario);
    assert.ok(VIDEO_SCENARIO_LIBRARY.some((scenario) => scenario.id === run.events[4].videoScenario.id));
    assert.ok(run.events[4].introEvent);
    assert.equal(run.events[4].introEvent.sceneType, "choice");
    assert.equal(run.events[4].introEvent.choices.length, 3);
    assert.ok(EVENT_TEMPLATES.some((template) => template.id === run.events[4].introEvent.id));
    assert.equal(run.events[6].id, "video-call-scam");
    assert.ok(run.events[6].videoScenario);
    assert.ok(VIDEO_SCENARIO_LIBRARY.some((scenario) => scenario.id === run.events[6].videoScenario.id));
    assert.notEqual(run.events[4].videoScenario.id, run.events[6].videoScenario.id);
    assert.ok(run.events[6].introEvent);
    assert.equal(run.events[6].introEvent.sceneType, "choice");
    assert.equal(run.events[6].introEvent.choices.length, 3);
    assert.ok(EVENT_TEMPLATES.some((template) => template.id === run.events[6].introEvent.id));
    assert.equal(
      new Set([
        run.events[0].introEvent.id,
        run.events[1].introEvent.id,
        run.events[2].introEvent.id,
        run.events[3].introEvent.id,
        run.events[4].introEvent.id,
        run.events[5].id,
        run.events[6].introEvent.id,
      ]).size,
      7,
    );
    assert.equal(run.events.filter((event) => event.id === "voice-call-scam").length, 1);
    assert.equal(run.events.filter((event) => event.sceneType === "email").length, 1);
    assert.equal(run.events.filter((event) => event.id === "sms-phishing").length, 1);
    assert.equal(run.events.filter((event) => event.id === "wechat-scam").length, 1);
    assert.equal(run.events.filter((event) => event.id === "video-call-scam").length, 2);
    for (const videoEvent of [run.events[4], run.events[6]]) {
      assert.deepEqual(
        videoEvent.choices.map((choice) => choice.id).sort(),
        ["video-call-refuse", "video-call-continue", "video-call-transfer"].sort(),
      );
      const expectedVideoLabels = videoEvent.videoScenario.choices
        ? videoEvent.videoScenario.choices.map((choice) => choice.label)
        : ["画面声音都熟悉，先按对方要求处理", "情况紧急，先换渠道核实身份", "稳住情况，继续与对方通话了解信息"];
      assert.deepEqual(videoEvent.choices.map((choice) => choice.label).sort(), expectedVideoLabels.sort());
    }

    for (const index of fixedSceneIndexes) {
      assert.equal(run.events[index].truthKind, "scam");
      assert.equal(run.events[index].isGray, false);
    }

    const choiceEvents = run.events.slice(5, 6);
    assert.equal(choiceEvents.length, 1);
    assert.ok(choiceEvents.every((event) => event.sceneType === "choice"));
    assert.equal(choiceEvents[0].truthKind, "genuine");

    for (const event of run.events) {
      const expectedChoiceCount = ["sms", "email"].includes(event.sceneType)
        ? 2
        : event.voiceScenario?.id === "forged-thailand-embassy-isolation"
          ? 4
          : 3;
      assert.equal(event.choices.length, expectedChoiceCount);
      for (const choice of event.choices) {
        const minimumDelta = event.voiceScenario?.id === "fake-clinic-police-gold"
          ? -1_800_000
          : event.voiceScenario?.id === "forged-thailand-embassy-isolation"
            ? -100_000
          : event.wechatScenario?.id === "overseas-student-money-laundering-gold"
            ? -1_480_000
            : event.wechatScenario?.id === "dating-verification-rebate"
              ? -148_741.54
              : -70_000;
        assert.ok(choice.delta <= 0 && choice.delta >= minimumDelta);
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
  assert.equal(genuineCounts[1], samples);
  assert.equal(sampledEmailScenarioIds.size, EMAIL_SCENARIO_LIBRARY.length);
  assert.equal(sampledSmsScenarioIds.size, SMS_SCENARIO_LIBRARY.length);
  assert.equal(sampledWechatScenarioIds.size, WECHAT_SCENARIO_LIBRARY.length);
  assert.equal(
    sampledVoiceScenarioIds.size,
    VOICE_SCENARIO_LIBRARY.filter((scenario) => scenario.enabled !== false).length,
  );
  assert.ok(grayCounts[0] > 0);
  assert.ok(grayCounts[1] > 0);

  for (const persona of Object.values(PERSONAS)) assert.equal("boss" in persona, false);
});
