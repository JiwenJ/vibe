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
  assert.match(html, /8 日防骗生存肉鸽/);
  assert.match(html, /领取 ¥100,000/);
  assert.match(html, /8 种反诈人格/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|Your site is taking shape/i);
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
  assert.match(page, /grossLoss/);
  assert.match(page, /falsePositives/);
  assert.match(page, /eventIndex === 6/);
  assert.match(page, /choiceLock\.current/);
  assert.match(page, /fetch\("\/api\/boss"/);
  assert.match(page, /generateAiBoss/);
  assert.match(page, /"choice-speaking"/);
  assert.match(page, /setSelectedChoice\(choice\)/);
  assert.match(page, /new SpeechSynthesisUtterance\(choice\.label\)/);
  assert.match(page, /const VOICE_AUDIO_SRC = "\/speech\.mp3"/);
  assert.match(page, /const VOICE_AUDIO_WINDOWS = \[/);
  assert.match(page, /\{ start: 5\.4, end: 14\.85 \}/);
  assert.match(page, /\{ start: 30\.5, end: 40\.55 \}/);
  assert.match(page, /const VOICE_AUDIO_START_SECONDS = VOICE_AUDIO_WINDOWS\[0\]\.start/);
  assert.match(page, /src=\{VOICE_AUDIO_SRC\}/);
  assert.match(page, /type="audio\/mpeg"/);
  assert.match(page, /onTimeUpdate=\{syncDialogueWithRecording\}/);
  assert.match(page, /onPlay=\{startDialogueSync\}/);
  assert.match(page, /window\.requestAnimationFrame\(updateFromAudioClock\)/);
  assert.match(page, /turn\.text\.slice\(0, activeTurnCharacterCount\)/);
  assert.match(page, /onEnded=\{\(\) => finishVoice\(sequenceId\.current\)\}/);
  assert.match(page, /audio\.play\(\)\.catch/);
  assert.match(page, /chooseMandarinVoice\(voices, "user"\)/);
  assert.match(page, /utterance\.rate = 0\.98/);
  assert.match(page, /utterance\.pitch = 1/);
  assert.match(page, /aria-label="通话字幕"/);
  assert.doesNotMatch(page, /双角色通话模拟|用户 · 发给骗子|对方正在等你提供短信验证码/);
  const voiceSceneSource = page.slice(
    page.indexOf("function VoiceCallScene"),
    page.indexOf("function AxisRow"),
  );
  assert.doesNotMatch(voiceSceneSource, /骗子|模拟|演绎|choice\.hint|voice-transfer|voice-refuse/);
  assert.doesNotMatch(voiceSceneSource, /prepareDialogue|playDialogueTurn|speechSegments/);
  assert.match(page, /onChoose\(submittedChoice\)/);
  assert.match(page, /const IOS_HOME_APPS = \[/);
  assert.match(page, /label: "微信"/);
  assert.match(page, /label: "抖音"/);
  assert.match(page, /const IOS_DOCK_APPS = \[/);
  assert.match(page, /label: "电话"/);
  assert.match(page, /className="voice-ios-dock"/);
  assert.match(page, /const VOICE_CALL_NUMBER = "133 9348 9218"/);
  assert.match(page, /const VOICE_CALL_REGION = "山西 运城"/);
  assert.match(page, /className="voice-sim-badge">主号/);
  assert.doesNotMatch(page, /电话 · 来电|陌生号码 · 可能来自北京|010 5628 9137/);
  assert.match(page, /"ringing" \| "preview" \| "playing" \| "decision"/);
  assert.match(page, /setVideoStage\("preview"\)/);
  assert.match(page, /className="wechat-video-banner"/);
  assert.match(page, /aria-label="朋友邀请你进行微信视频通话"/);
  assert.doesNotMatch(page, /魏志昕/);
  assert.match(page, /className="wechat-video-live-ignore"/);
  assert.match(page, /className="wechat-video-controls"/);
  assert.match(page, /className="microphone"><b \/>/);
  assert.match(page, /className="portrait"><b \/>/);
  assert.match(page, /className="flip"><b \/><b \/>/);
  assert.match(page, /videoStage === "preview"/);
  assert.doesNotMatch(page, /video-simulated-scene|video-simulation-label|video-subtitle|模拟视频画面|视频播放完毕|点击接听，查看对方的视频请求/);
  assert.match(page, /src="\/wechat-id-proof-v1\.png"/);
  assert.match(page, /src="\/wechat-user-avatar-v1\.png"/);
  assert.match(page, /className="wechat-back-icon"/);
  assert.match(page, /className="wechat-more-icon"/);
  assert.match(page, /className="wechat-transfer-summary"/);
  assert.match(page, /className="wechat-input-mic-v2"/);
  assert.match(page, /thread\.scrollTo\(\{ top: thread\.scrollHeight/);
  assert.match(page, /function StreamedChatText/);
  assert.match(page, /text\.slice\(0, visibleLength\)/);
  assert.match(page, /const punctuationPause = \/\[，。！？；：\]\//);
  assert.match(page, /onAdvanceStage\(4\)/);
  assert.match(globals, /\.wechat-stream-cursor \{/);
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
  assert.match(globals, /\.wechat-video-actions\.connected \{/);
  assert.match(globals, /\.wechat-video-controls \.microphone > b \{/);
  assert.match(globals, /\.wechat-video-controls \.portrait > b::before,/);
  assert.match(globals, /\.wechat-video-controls \.flip > b \{/);
  assert.match(globals, /url\("\/video-call-background-v1\.png"\)/);
  assert.doesNotMatch(globals, /\.wechat-video-feed \{[\s\S]*?blur\(6px\)/);
  assert.match(globals, /\.wechat-contact-avatar > img,[\s\S]*?object-fit: cover;/);
  assert.match(globals, /\.wechat-id-photo > img \{[\s\S]*?object-fit: cover;/);
  assert.match(globals, /\.wechat-decision > \.wechat-transfer-summary \{/);
  assert.doesNotMatch(page, /createBoss/);
  assert.match(bossRoute, /https:\/\/api\.deepseek\.com\/chat\/completions/);
  assert.match(bossRoute, /response_format: \{ type: "json_object" \}/);
  assert.match(bossRoute, /process\.env\.DEEPSEEK_API_KEY/);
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
  await access(new URL("../public/speech.mp3", import.meta.url));
  await access(new URL("../public/wechat-id-proof-v1.png", import.meta.url));
  await access(new URL("../public/wechat-user-avatar-v1.png", import.meta.url));
  await access(new URL("../public/video-call-background-v1.png", import.meta.url));
  await assert.rejects(access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)));
});

test("run generation obeys truth, scene-type, gray-event, golden-seed, and loss invariants", async () => {
  const { EVENT_TEMPLATES, PERSONAS, SCENE_TYPE_LABELS, createRun } = await import(
    new URL("../app/game-data.ts", import.meta.url)
  );

  assert.equal(EVENT_TEMPLATES.length, 12);
  assert.deepEqual(Object.keys(SCENE_TYPE_LABELS), ["choice", "video", "audio", "chat", "sms", "boss"]);
  assert.deepEqual(Object.keys(PERSONAS).sort(), ["EDC", "EDO", "ESC", "ESO", "IDC", "IDO", "ISC", "ISO"]);

  const rng = makeRng();
  const samples = 4_000;
  let golden = 0;
  const genuineCounts = { 1: 0, 2: 0 };
  const grayCounts = { 1: 0, 2: 0 };
  const expectedSceneTypes = ["video", "sms", "chat", "audio", "choice", "choice", "video"];
  const fixedSceneIndexes = [0, 1, 2, 3, 6];

  for (let sample = 0; sample < samples; sample += 1) {
    const run = createRun(rng);
    assert.equal(run.events.length, 7);
    assert.deepEqual(run.events.map((event) => event.sceneType), expectedSceneTypes);
    assert.ok(run.genuineCount === 1 || run.genuineCount === 2);
    assert.ok(run.grayCount === 1 || run.grayCount === 2);
    assert.equal(run.events.filter((event) => event.truthKind === "genuine").length, run.genuineCount);
    assert.equal(run.events.filter((event) => event.isGray).length, run.grayCount);
    assert.equal(run.events[0].id, "video-call-scam");
    assert.equal(run.events[1].id, "sms-phishing");
    assert.equal(run.events[2].id, "wechat-scam");
    assert.equal(run.events[3].id, "voice-call-scam");
    assert.equal(run.events[6].id, "video-call-scam");
    assert.equal(run.events.filter((event) => event.id === "voice-call-scam").length, 1);
    assert.equal(run.events.filter((event) => event.id === "sms-phishing").length, 1);
    assert.equal(run.events.filter((event) => event.id === "wechat-scam").length, 1);
    assert.equal(run.events.filter((event) => event.id === "video-call-scam").length, 2);
    assert.deepEqual(
      run.events[3].choices.map((choice) => choice.label).sort(),
      [
        "先独自在软件内找官方入口核对相关订单",
        "细节都对上了，配合流程更省事省心",
        "问问能不能延后半小时核验，先翻翻自己的订单记录",
      ].sort(),
    );

    for (const index of fixedSceneIndexes) {
      assert.equal(run.events[index].truthKind, "scam");
      assert.equal(run.events[index].isGray, false);
    }

    const choiceEvents = run.events.slice(4, 6);
    assert.equal(choiceEvents.length, 2);
    assert.ok(choiceEvents.every((event) => event.sceneType === "choice"));
    assert.equal(new Set(choiceEvents.map((event) => event.id)).size, choiceEvents.length);

    for (const event of run.events) {
      assert.equal(event.choices.length, ["video-call-scam", "sms-phishing", "wechat-scam"].includes(event.id) ? 2 : 3);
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
  assert.ok(genuineCounts[2] / samples > 0.71 && genuineCounts[2] / samples < 0.79);
  assert.ok(grayCounts[1] / samples > 0.45 && grayCounts[1] / samples < 0.55);

  for (const persona of Object.values(PERSONAS)) assert.equal("boss" in persona, false);
});
