export type AxisScores = {
  evidence: number;
  social: number;
  observe: number;
};

export type MarkId = "infoLeak" | "socialAudit" | "cautious" | "deviceExposed";

export const MARK_META: Record<MarkId, { icon: string; name: string; description: string }> = {
  infoLeak: {
    icon: "🔓",
    name: "信息泄露",
    description: "后续联系者可能掌握更多与你有关的细节。",
  },
  socialAudit: {
    icon: "📣",
    name: "社交核验",
    description: "你开始习惯把重要信息交给可信的人共同判断。",
  },
  cautious: {
    icon: "👀",
    name: "草木皆兵",
    description: "你对正常细节也多了一层怀疑，真假因此更难分。",
  },
  deviceExposed: {
    icon: "📱",
    name: "设备暴露",
    description: "设备信息已经外流，后续话术会显得更贴身。",
  },
};

export type TruthKind = "scam" | "genuine";

export type SceneType = "choice" | "video" | "audio" | "chat" | "sms" | "email" | "boss";

export const SCENE_TYPE_LABELS: Record<SceneType, string> = {
  choice: "选择题",
  video: "视频题",
  audio: "音频题",
  chat: "聊天题",
  sms: "短信题",
  email: "邮件题",
  boss: "Boss 题",
};

type ChoiceOutcome = {
  result: string;
  tip: string;
  delta: number;
  mark?: MarkId;
  falsePositive?: boolean;
};

type ChoiceBlueprint = {
  id: string;
  label: string;
  hint: string;
  traits: AxisScores;
  outcomes: Record<TruthKind, ChoiceOutcome>;
};

type TruthBlueprint = {
  truthLabel: string;
  caller: string;
  setup: string;
  signals: string[];
  noise: string[];
};

type ForcedCost = {
  amount: number;
  suffix: string;
};

export type EmailBodyBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "fields"; items: Array<{ label: string; value: string }> }
  | { type: "ordered-list"; items: string[] }
  | { type: "link"; label: string; url: string }
  | { type: "signature"; lines: string[] };

export type EmailScenario = {
  id: string;
  category: "金融" | "个人信息" | "商业机密" | "人身安全";
  gameTitle: string;
  truthLabel: string;
  setup: string;
  signals: string[];
  noise: string[];
  senderName: string;
  senderAddress: string;
  recipient: string;
  subject: string;
  preview: string;
  receivedAt: string;
  phoneTime: string;
  battery: number;
  blocks: EmailBodyBlock[];
  riskyLabel: string;
  riskyHint: string;
  riskyDelta: number;
  riskyResult: string;
  riskyTip: string;
};

export type EventTemplate = {
  id: string;
  sceneType: Exclude<SceneType, "boss">;
  icon: string;
  category: string;
  title: string;
  grayEligible: boolean;
  emailScenario?: EmailScenario;
  forcedCost?: ForcedCost;
  variants: Record<TruthKind, TruthBlueprint>;
  choices: ChoiceBlueprint[];
};

export type ResolvedChoice = {
  id: string;
  label: string;
  hint: string;
  result: string;
  tip: string;
  delta: number;
  traits: AxisScores;
  mark?: MarkId;
  falsePositive?: boolean;
};

export type SmsScenario = {
  id: string;
  category: "金融" | "个人信息" | "人身安全";
  sender: string;
  message: string;
  link: string;
  footer?: string;
};

export type VideoScenario = {
  id: string;
  category: string;
  title: string;
  caller: string;
  scene: string;
  truthLabel: string;
  notificationName: string;
  phoneTime: string;
  battery: number;
  videoSrc: string;
  durationSeconds: number;
  decisionPrompt: string;
  choices?: ResolvedChoice[];
  teachingNotes: string[];
};

export type WechatScenarioParticipant = {
  id: string;
  name: string;
  avatarLabel: string;
};

export type WechatScenarioMessage = {
  id: string;
  kind: "message" | "system" | "image" | "outgoing";
  text?: string;
  senderId?: string;
  imageSrc?: string;
  imageAspect?: "landscape" | "portrait";
  alt?: string;
};

export type WechatScenario = {
  id: string;
  category: string;
  title: string;
  caller: string;
  scene: string;
  truthLabel: string;
  headerName: string;
  notificationSender: string;
  notificationPreview: string;
  conversationLabel: string;
  time: string;
  battery: number;
  participants: WechatScenarioParticipant[];
  openingMessages: WechatScenarioMessage[];
  replyPrompt: string;
  replyOptions: Array<{ id: string; text: string }>;
  followupBeforeEvidence: WechatScenarioMessage[];
  evidence?: {
    senderId: string;
    imageSrc: string;
    imageAspect?: "landscape" | "portrait";
    alt: string;
  };
  followupAfterEvidence: WechatScenarioMessage[];
  decisionWaitingText: string;
  choices: ResolvedChoice[];
  teachingNotes: string[];
};

export type VoiceDialogueRole = "scammer" | "user";

export type VoiceScenarioDialogueTurn = {
  role: VoiceDialogueRole;
  text: string;
  start: number;
  end: number;
  audioSrc?: string;
};

export type VoiceScenario = {
  id: string;
  enabled?: boolean;
  category: string;
  title: string;
  caller: string;
  scene: string;
  truthLabel: string;
  phoneNumber: string;
  country?: string;
  region: string;
  phoneTime: string;
  battery: number;
  audioSrc?: string;
  dialogue: VoiceScenarioDialogueTurn[];
  choices?: ResolvedChoice[];
  teachingNotes: string[];
};

export type ResolvedEventBase = {
  id: string;
  sceneType: Exclude<SceneType, "boss">;
  icon: string;
  category: string;
  caller: string;
  title: string;
  scene: string;
  truthLabel: string;
  truthKind: TruthKind;
  isGray: boolean;
  choices: ResolvedChoice[];
};

export type ResolvedEvent = ResolvedEventBase & {
  introEvent?: ResolvedEventBase;
  emailScenario?: EmailScenario;
  smsScenario?: SmsScenario;
  videoScenario?: VideoScenario;
  wechatScenario?: WechatScenario;
  voiceScenario?: VoiceScenario;
};

export type BossOutcome = "counter" | "contain" | "fall";

export type BossChoice = ResolvedChoice & {
  bossOutcome: BossOutcome;
  ending: string;
};

export type BossEvent = {
  id: string;
  sceneType: "boss";
  icon: string;
  category: string;
  caller: string;
  title: string;
  scene: string;
  truthLabel: string;
  choices: BossChoice[];
};

export type PersonaKey = "EDC" | "EDO" | "ESC" | "ESO" | "IDC" | "IDO" | "ISC" | "ISO";

export type Persona = {
  key: PersonaKey;
  name: string;
  title: string;
  strength: string;
  blindSpot: string;
  quote: string;
};

const axis = (evidence: number, social: number, observe: number): AxisScores => ({
  evidence,
  social,
  observe,
});

const o = (
  delta: number,
  result: string,
  tip: string,
  extra: Pick<ChoiceOutcome, "mark" | "falsePositive"> = {},
): ChoiceOutcome => ({ delta, result, tip, ...extra });

const genericTips = {
  channel: "核验入口应由你独立寻找，不能只使用对方提供的链接、号码或群聊。",
  identity: "能说出个人信息不等于身份真实，关键动作应换渠道确认。",
  urgency: "催促、保密和临时换账户同时出现时，应暂停资金操作。",
  payment: "小额试单、保证金和安全账户都不能证明交易真实。",
};

const VIDEO_CALL_SCAM_TEMPLATE: EventTemplate = {
  id: "video-call-scam",
  sceneType: "video",
  icon: "📹",
  category: "微信视频",
  title: "脸和声音都很熟，收款卡却不熟",
  grayEligible: false,
  variants: {
    scam: {
      truthLabel: "真相 · 冒充熟人视频诈骗",
      caller: "视频里的朋友",
      setup: "朋友突然发起微信视频，声称正在医院，需要你立刻把手术押金转到另一个账户。",
      signals: ["视频只允许对方单向说话", "收款人并非本人或医院", "对方要求不要告诉其他家人"],
      noise: ["视频里的脸和声音都很熟悉", "对方能说出家庭成员姓名", "来电来自熟人的原微信账号"],
    },
    genuine: {
      truthLabel: "真相 · 真实家人求助",
      caller: "正在医院的朋友",
      setup: "朋友从医院发起视频，希望你协助处理手术缴费。",
      signals: ["家庭群里其他亲属能确认位置", "医院公开电话可查询登记", "费用可以直接付到医院官方渠道"],
      noise: ["视频画面同样断断续续", "对方同样要求尽快处理", "使用的是陌生收款渠道"],
    },
  },
  choices: [
    {
      id: "video-call-refuse",
      label: "情况紧急，先换渠道核实身份",
      hint: "暂停付款，从原号码或共同联系人确认",
      traits: axis(1, 1, -1),
      outcomes: {
        scam: o(0, "你没有按视频中的要求操作。换渠道联系后，真正的表哥确认自己从未发起这次视频，账户和音视频素材已被冒用。", "视频中的脸和声音都可能被伪造或盗用，提交信息或操作资金前应通过另一条现实渠道核验。", { mark: "socialAudit" }),
        genuine: o(0, "家人与医院都确认了情况，你改用医院官方缴费入口处理。", genericTips.identity),
      },
    },
    {
      id: "video-call-continue",
      label: "稳住情况，继续与对方通话了解信息",
      hint: "暂不付款，留在当前通话继续观察",
      traits: axis(0, -1, 1),
      outcomes: {
        scam: o(0, "你没有立即转账。继续追问时，对方反复回避医院名称、病区和可核验细节，骗局逐渐露出破绽。", "继续周旋可以获得线索，但不能替代换渠道核验；涉及转账时应尽快结束当前通话，独立联系本人或医院。"),
        genuine: o(0, "求助情况真实，你在通话中确认了更多细节，但仍需要通过独立渠道核实身份和收款方。", genericTips.identity),
      },
    },
    {
      id: "video-call-transfer",
      label: "画面声音都熟悉，先按对方要求处理",
      hint: "把熟悉的脸和声音当作身份依据",
      traits: axis(-1, -1, 1),
      outcomes: {
        scam: o(-65_000, "熟悉的脸和声音一直催你快一点。你按要求提交资料并完成操作后，六万五千元随即转出，真正的表哥随后确认那不是他。", "视频画面不能单独证明身份；陌生提交入口、保密要求和紧急资金操作同时出现时，应立即停止。", { mark: "deviceExposed" }),
        genuine: o(-25_000, "求助真实，但直接转入个人账户仍让这笔钱离开了余额。", genericTips.payment),
      },
    },
  ],
};

export const VIDEO_SCENARIO_LIBRARY: VideoScenario[] = [
  {
    id: "fake-cousin-urgent-submit",
    category: "熟人视频来电",
    title: "表哥在视频里催你立即处理，画面声音都能信吗",
    caller: "微信里的“表哥”",
    scene: "一个自称表哥的人突然发起微信视频，通过熟悉的画面和声音催促你立即按他的要求提交处理。",
    truthLabel: "真相 · 冒充表哥视频诈骗",
    notificationName: "表哥",
    phoneTime: "19:18",
    battery: 39,
    videoSrc: "/video-fake-cousin-urgent-submit-v1.mp4",
    durationSeconds: 15.07,
    decisionPrompt: "视频已经结束，对方仍在催你立即按要求处理。",
    teachingNotes: [
      "熟悉的脸和声音可能来自偷拍视频、换脸或声音克隆，不能单独证明对方身份。",
      "涉及提交敏感信息或资金操作时，应结束当前通话并换一条独立渠道联系本人。",
      "继续通话可以收集线索，但不能替代独立身份核验。",
    ],
  },
  {
    id: "fake-overseas-recruitment-video",
    category: "海外招聘视频",
    title: "视频里展示了海外岗位，招聘公司就一定真实吗",
    caller: "视频里的“海外招聘顾问”",
    scene: "一名招聘人员通过手持视频展示所谓海外工作环境，声称岗位高薪、包机票住宿，催促你立即发送护照照片或支付保证金锁定名额。",
    truthLabel: "真相 · 虚假海外高薪招聘诈骗",
    notificationName: "海外招聘顾问",
    phoneTime: "10:26",
    battery: 62,
    videoSrc: "/video-fake-overseas-recruitment-v1.mp4",
    durationSeconds: 15.07,
    decisionPrompt: "视频已经结束，对方正在催你立即提交护照或支付保证金锁定岗位。",
    choices: [
      {
        id: "video-call-transfer",
        label: "立即发送护照照片",
        hint: "把护照个人资料页发给对方，配合办理所谓工作签证",
        result: "你发送了清晰的护照照片。对方随后失联，证件资料被用于注册非法账户并在黑产渠道流转，引发持续的身份冒用风险和资金损失。",
        tip: "招聘人员主动展示环境或证件不能证明公司真实。护照照片属于高度敏感信息，必须在独立核验雇主、岗位和签证流程后，通过正规渠道提交。",
        delta: -30_000,
        traits: axis(-1, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "video-call-refuse",
        label: "先支付保证金锁定岗位",
        hint: "先转账两万元，保留高薪岗位和出境名额",
        result: "你支付了所谓岗位保证金。收款后，对方又以签证费、体检费和培训费继续催款；你停止付款时，招聘顾问已经将你拉黑。",
        tip: "正规招聘不会用私人转账收取岗位保证金。高薪、低门槛、名额紧张和先付款锁岗同时出现，是虚假海外招聘的典型信号。",
        delta: -20_000,
        traits: axis(0, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "video-call-continue",
        label: "暂停沟通，通过官方渠道核验公司与招聘资质",
        hint: "不交证件、不转账，独立查询公司、岗位、劳务与签证资质",
        result: "你暂停沟通，没有发送护照或支付费用，并通过商务、外事及正规劳务渠道核验。查询结果显示该公司没有对应的海外招聘和劳务资质。",
        tip: "海外求职应独立核验公司登记、对外劳务合作资质、工作签证和实际工作地点，并把完整行程告知家人。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "手持视频、办公环境和招聘人员出镜都可能经过摆拍或盗用，不能代替公司与招聘资质核验。",
      "护照照片属于高度敏感身份资料；在未确认雇主和签证流程前，不应通过私人聊天发送。",
      "海外高薪、低门槛、包机票住宿、催交保证金或要求保密出境同时出现时，应停止联系并通过官方劳务、商务和外事渠道核验。",
    ],
  },
  {
    id: "dating-traffic-brush-order-video",
    category: "交友引流刷单",
    title: "刚才确实赚到了钱，再做一次任务就可靠吗",
    caller: "视频里的“交友平台客服”",
    scene: "对方通过视频展示所谓交友平台和返利任务。你刚收到一笔小额收益，客服随即提示继续完成下一单，就能解锁更多收益和交友权益。",
    truthLabel: "真相 · 交友引流刷单返利诈骗",
    notificationName: "交友平台客服",
    phoneTime: "22:08",
    battery: 47,
    videoSrc: "/video-dating-brush-order-v1.mp4",
    durationSeconds: 15.07,
    decisionPrompt: "视频已经结束，客服正在催你趁收益到账继续完成下一笔任务。",
    choices: [
      {
        id: "video-call-transfer",
        label: "看到刚才确实有收益，顺着提示再尝试一次",
        hint: "把小额到账当作可靠证明，继续支付下一笔任务款",
        result: "你支付了一万八千元继续任务。平台随即提示操作顺序错误、返利账户被冻结，客服又要求补交修复费和解冻费，已经支付的钱无法提现。",
        tip: "先用小额返利建立信任，再以操作错误、账户冻结为由要求大额补款，是刷单返利诈骗的典型升级路径。真实到账不等于后续任务可靠。",
        delta: -18_000,
        traits: axis(-1, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "video-call-refuse",
        label: "兴奋之余仍有怀疑，换个正规渠道确认是否可靠",
        hint: "暂停当前任务，从正规平台和官方反诈渠道独立核验",
        result: "你没有继续付款，而是从正规应用和官方反诈渠道查询。官方确认不存在所谓交友返利认证，当前链接和收款账户均存在诈骗风险。",
        tip: "核验渠道必须由你独立寻找，不能使用客服提供的链接、号码或群聊。小额返款可以由骗子主动控制，不能证明平台真实。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
      {
        id: "video-call-continue",
        label: "察觉情况不对，立即退出并停止后续操作",
        hint: "不再点击、不再支付，保存聊天、链接和收款记录",
        result: "你立即退出任务并停止后续操作，同时保存聊天记录、链接和收款信息。对方继续以错过收益和影响交友资格施压，但没有获得更多钱款。",
        tip: "出现垫资任务、层层加码或补款解冻时，应立即停止支付。不要因已经投入时间或收到过小额返利而继续追款。",
        delta: 0,
        traits: axis(1, 0, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "交友只是引流入口，骗子会用小额返利制造平台真实、任务可赚钱的错觉。",
      "后续常以连单、操作错误、账户冻结、信誉不足等理由要求不断加码，任何补款都不会真正解冻提现。",
      "出现垫资返利任务时应立即停止，保存聊天和支付记录，并通过正规平台、银行及官方反诈渠道核验和求助。",
    ],
  },
  {
    id: "minor-game-benefit-inducement-video",
    category: "未成年人游戏福利",
    title: "免费游戏福利需要使用家长手机认证，能继续操作吗",
    caller: "视频里的“游戏福利客服”",
    scene: "对方通过视频声称可以免费领取稀有皮肤和游戏福利，要求未成年人拿家长手机按提示完成扫码和认证，并强调不要告诉家长。",
    truthLabel: "真相 · 未成年人游戏福利诱导诈骗",
    notificationName: "游戏福利客服",
    phoneTime: "16:40",
    battery: 69,
    videoSrc: "/video-minor-game-benefit-v1.mp4",
    durationSeconds: 15.07,
    decisionPrompt: "视频已经结束，对方仍在催你拿家长手机继续完成所谓福利认证。",
    choices: [
      {
        id: "video-call-transfer",
        label: "按提示继续操作",
        hint: "使用家长手机扫码、授权，并按对方指导完成认证",
        result: "你按照提示使用家长手机继续操作，并在视频指导下完成扫码和授权。骗子借机获取支付权限并转走五万元，所谓游戏福利始终没有到账。",
        tip: "免费游戏福利不会要求使用家长手机、提供验证码或开启屏幕共享。任何绕开监护人、远程指导支付操作的要求都应立即停止。",
        delta: -50_000,
        traits: axis(-1, -1, 1),
        mark: "deviceExposed",
      },
      {
        id: "video-call-refuse",
        label: "停下来核实情况",
        hint: "暂停当前操作，询问家长并从游戏官方渠道查询活动",
        result: "你停止操作并告诉家长，从游戏官方公告和客服入口核实。官方确认没有这项福利活动，也不会要求未成年人使用家长手机完成认证。",
        tip: "游戏活动应从官方客户端、官网公告或官方客服独立核验。不要使用视频中的链接、二维码或联系方式作为唯一依据。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
      {
        id: "video-call-continue",
        label: "立即结束通话",
        hint: "不扫码、不授权，直接挂断并向家长说明情况",
        result: "你立即结束通话，没有继续扫码或授权，并把经过告诉家长。对方随后不断催促和恐吓，但无法继续控制设备或账户。",
        tip: "当陌生人要求保密、催促使用家长设备或以账号处罚相威胁时，应立即挂断并向家长、老师或警方求助。",
        delta: 0,
        traits: axis(1, 0, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "骗子会用免费皮肤、游戏道具和限时福利吸引未成年人，再诱导使用家长手机完成支付或账户授权。",
      "不要告诉家长、开启屏幕共享、扫描陌生二维码、提供验证码或支付密码，都是明确的诈骗危险信号。",
      "未成年人遇到陌生人的支付、认证或解冻要求，应立即停止操作并向家长、老师或警方求助。",
    ],
  },
  {
    id: "ai-son-urgent-subscription-video",
    category: "AI冒充亲人视频",
    title: "视频里明明是儿子本人，陌生收款账户也能直接转吗",
    caller: "视频里的“儿子”",
    scene: "“儿子”突然发起视频，声称有一个即将截止的紧急认购机会，需要你马上把钱转到朋友的银行卡，错过就无法参与。",
    truthLabel: "真相 · AI换脸与声音克隆冒充儿子诈骗",
    notificationName: "儿子",
    phoneTime: "13:12",
    battery: 52,
    videoSrc: "/video-ai-son-urgent-subscription-v1.mp4",
    durationSeconds: 15.07,
    decisionPrompt: "视频已经结束，“儿子”仍在催你立即向陌生银行卡转账完成认购。",
    choices: [
      {
        id: "video-call-transfer",
        label: "视频里是清清楚楚的儿子本人，又主动打了视频过来——先转了吧，别耽误他的机会",
        hint: "相信视频中的脸和声音，立即向对方提供的银行卡转账",
        result: "你向陌生银行卡转出六万五千元。真正的儿子稍后回电，确认自己从未发起视频或参与认购；视频中的脸和声音均由盗取素材与AI技术伪造。",
        tip: "视频画面和声音都可能被换脸、克隆或预录素材伪造。亲友紧急借款或投资时，必须通过原号码、共同联系人和约定暗号交叉核验。",
        delta: -65_000,
        traits: axis(-1, -1, 1),
        mark: "deviceExposed",
      },
      {
        id: "video-call-refuse",
        label: "银行卡的名字不是儿子的，他今天的说话方式也不太对——先打个电话问问再说",
        hint: "停止转账，挂断后拨打通讯录中的原号码独立核实",
        result: "你没有使用视频中提供的联系方式，而是拨打通讯录里的原号码。真正的儿子接听后确认没有认购计划，陌生银行卡与他毫无关系。",
        tip: "收款人不是亲友本人、表达方式异常和突然催促转账都是重要信号。核验必须离开当前视频，通过你原本保存的号码重新联系。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
      {
        id: "video-call-continue",
        label: "他可能真的急着用钱，但我再问一句具体情况，等他回我了再操作",
        hint: "留在当前对话继续追问，不通过独立渠道确认身份",
        result: "你继续追问后，对方利用泄露的家庭信息给出看似合理的回答。你先转了两万元认购定金，随后才从真正的儿子处得知视频和项目都是假的。",
        tip: "只在同一个可疑对话中追加问题，答案仍可能来自泄露信息或预设剧本。继续追问不能替代跨渠道身份核验。",
        delta: -20_000,
        traits: axis(0, -1, 1),
        mark: "infoLeak",
      },
    ],
    teachingNotes: [
      "AI换脸、声音克隆和预录视频可以同时伪造亲友的脸、声音与说话方式，视频通话本身不再是充分的身份证明。",
      "亲友突然要求向非本人账户紧急转账时，应挂断当前通话，通过原号码、共同联系人或家庭约定暗号独立核验。",
      "继续在原对话追问可能仍会被泄露信息和预设剧本欺骗；收款人异常和紧迫催促出现时，不应先转任何定金。",
    ],
  },
  {
    id: "ai-laozhou-hospital-loan-video",
    category: "AI冒充好友视频",
    title: "十年好友在医院视频借款，画面熟悉就能直接相信吗",
    caller: "视频里的“老周”",
    scene: "相识十年的好友老周突然从医院发起视频，声称家人急需缴纳住院押金，请你马上把钱转到另一名联系人账户。",
    truthLabel: "真相 · AI换脸冒充多年好友医院借款",
    notificationName: "老周",
    phoneTime: "20:34",
    battery: 44,
    videoSrc: "/video-ai-laozhou-hospital-loan-v1.mp4",
    durationSeconds: 15.07,
    decisionPrompt: "视频已经结束，“老周”仍在催你尽快把医院押金转到陌生账户。",
    choices: [
      {
        id: "video-call-transfer",
        label: "十年交情，应该不会有假",
        hint: "相信熟悉的脸、声音和多年关系，立即转账救急",
        result: "你向对方指定的陌生账户转出五万元。真正的老周随后回电，确认家人没有住院，自己的照片和声音素材被用于制作假视频。",
        tip: "交情真实不代表当前视频真实。AI换脸、声音克隆和盗号可以同时冒用熟人的外貌、声音与社交关系。",
        delta: -50_000,
        traits: axis(-1, -1, 1),
        mark: "deviceExposed",
      },
      {
        id: "video-call-refuse",
        label: "刚才那一瞬间，似乎有些不对",
        hint: "暂停转账，留意口型、画面和表达异常，再拨打原号码核实",
        result: "你注意到画面短暂卡顿、口型与声音并不完全同步，于是暂停转账并拨打老周原来的号码。真正的老周确认没有借款，账户没有损失。",
        tip: "画面边缘异常、口型不同步和表情僵硬可能是AI伪造线索，但最终仍应通过原号码或线下渠道独立核验。",
        delta: 0,
        traits: axis(1, 0, -1),
        mark: "socialAudit",
      },
      {
        id: "video-call-continue",
        label: "这件急事，也许该让另一个熟人知道",
        hint: "暂不转账，联系共同朋友交叉确认老周和医院情况",
        result: "你联系了共同好友核实情况。对方刚刚也收到同样的医院借款视频，随后大家通过老周原号码确认账号和视频均被冒用。",
        tip: "骗子常用保密和紧急情况阻止受害者向外核实。联系共同亲友能迅速打破单线操控，涉及资金时尤其有效。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "AI换脸和声音克隆可以利用公开或盗取的音视频素材冒充多年好友，熟悉感不能代替身份核验。",
      "医院急事、紧急借款和非本人收款账户同时出现时，应停止转账并通过原号码、共同好友或医院公开电话核实。",
      "画面异常可以作为警示，但最可靠的做法仍是离开当前视频，使用独立渠道交叉确认。",
    ],
  },
];

export const SMS_SCENARIO_LIBRARY: SmsScenario[] = [
  {
    id: "traffic-ticket",
    category: "金融",
    sender: "山东交警",
    message: "【山东交警】您的车辆鲁Q·A4U89于2026年7月15日在滨河大道存在1条违章记录（违规变道），点击查看违章照片及处理指引：",
    link: "http://sd-jiaojing-xxx.cc/ticket",
    footer: "退订回T",
  },
  {
    id: "music-vip-gift",
    category: "金融",
    sender: "网易云音乐",
    message: "【网易云音乐】尊敬的会员，您的黑胶VIP即将到期，现限时赠送您3个月会员，点击链接即可领取。",
    link: "http://music-yy-xxx.cc/vip",
    footer: "退订回T",
  },
  {
    id: "delivery-address",
    category: "金融",
    sender: "韵达快递",
    message: "【韵达快递】您好，您的包裹因地址信息不全无法派送，请点击链接补充地址信息，以免包裹退回。",
    link: "http://yd-xxx.cc/fix",
    footer: "退订回T",
  },
  {
    id: "game-skin-gift",
    category: "金融",
    sender: "王者荣耀",
    message: "【王者荣耀】恭喜您获得S39赛季限定皮肤“暗影猎手”×1，请在24小时内领取，逾期失效。点击链接绑定账号即可到账。",
    link: "http://pvp-xxx.cc/skin",
    footer: "退订回T",
  },
  {
    id: "job-recruitment",
    category: "个人信息",
    sender: "北京人才网",
    message: "【北京人才网】您好！您的简历已被某大型机构项目组选中，岗位：后勤资料整理员。月薪3万起，不坐班，主要负责文件归档和拍照留档。名额有限，请立即点击链接确认：",
    link: "http://zp-xxxx-668.cc/confirm",
    footer: "如有疑问加微信：hr_zhang_668",
  },
  {
    id: "insurance-form-help",
    category: "个人信息",
    sender: "手机联系人",
    message: "亲爱的，我表姐在保险公司上班，这个月业绩差一单就差一点达标了，她说只要帮忙填个资料就算完成了，不用花钱的。你能不能帮我填一下？就是要填姓名、身份证号和公司信息，她说核实一下就行。链接发你了，拜托啦～",
    link: "http://bx-yewu-xxx.cc/fill",
  },
];

const SMS_PHISHING_TEMPLATE: EventTemplate = {
  id: "sms-phishing",
  sceneType: "sms",
  icon: "✉️",
  category: "陌生短信",
  title: "一条短信，正催你把账户交出去",
  grayEligible: false,
  variants: {
    scam: {
      truthLabel: "真相 · 短信钓鱼链接",
      caller: "陌生短信发送方",
      setup: "一条短信以违章、会员福利、快递、游戏奖励、招聘或熟人求助为由，催促你点击其中的链接。",
      signals: ["链接域名与其声称的机构不一致", "短信要求填写账户或身份信息", "内容利用限时、退回或人情制造紧迫感"],
      noise: ["短信里的品牌和业务名称十分具体", "发送方看起来像熟悉的机构或联系人", "页面外观可能与正规服务高度相似"],
    },
    genuine: {
      truthLabel: "真相 · 官方账户提醒",
      caller: "账户安全中心",
      setup: "官方服务发送账户风险提醒，并建议你自行打开 App 查看。",
      signals: ["官方 App 同步出现风险提醒", "短信不包含外部链接", "处理过程不要求转账"],
      noise: ["短信同样要求尽快处理", "号码是陌生服务号", "提醒包含部分账户信息"],
    },
  },
  choices: [
    {
      id: "sms-back",
      label: "返回短信列表",
      hint: "不打开陌生短信中的链接",
      traits: axis(1, -1, -1),
      outcomes: {
        scam: o(0, "你返回了短信列表，没有打开其中的链接。随后通过官方 App、官网或可信联系人核验，发现短信内容并不真实。", "遇到短信中的业务提醒或熟人请求，应退出短信并从可信入口重新核验。"),
        genuine: o(0, "你返回短信列表，并从官方 App 找到了同一条风险提醒。", genericTips.channel),
      },
    },
    {
      id: "sms-link",
      label: "点击短信中的链接",
      hint: "进入短信提供的页面继续处理",
      traits: axis(-1, -1, 1),
      outcomes: {
        scam: o(-70_000, "短信里的仿冒页面套走了你的账户或身份信息，又以办理业务、领取奖励或完成核验为名造成扣款。", "短信中的蓝色链接不是官方凭证；不要在陌生页面填写验证码、密码、身份证信息或完成转账。", { mark: "infoLeak" }),
        genuine: o(0, "链接跳回官方 App，没有要求填写敏感信息或转账。", genericTips.channel),
      },
    },
  ],
};

export const EMAIL_SCENARIO_LIBRARY: EmailScenario[] = [
  {
    id: "course-registration",
    category: "个人信息",
    gameTitle: "AI 课程欢迎报名，链接却在等你的账户",
    truthLabel: "真相 · 仿冒课程报名邮件",
    setup: "一封以 AI 时代知识管理课程为名的邮件突然抵达，邀请你点击链接完成线下报名。",
    signals: ["链接域名与内部学习平台不一致", "邮件没有可核验的内部课程编号", "报名页面要求额外登录并填写敏感信息"],
    noise: ["课程名称和地点写得十分具体", "嘉宾信息来自真实公开资料", "排版与内部通知高度相似"],
    senderName: "du-learning",
    senderAddress: "course@du-learning.example.invalid",
    recipient: "我",
    subject: "【欢迎报名】AI时代知识管理新价值",
    preview: "线下课程名额有限，请点击报名链接完成登记。",
    receivedAt: "07-13 12:10",
    phoneTime: "17:42",
    battery: 37,
    blocks: [
      { type: "heading", text: "授课安排" },
      {
        type: "fields",
        items: [
          { label: "时间", value: "7月13日周一 14:00—15:30" },
          { label: "地点", value: "科技园 K1 号楼 F1" },
        ],
      },
      { type: "paragraph", text: "课程聚焦缩小知识差距、加速知识创造与发挥人机协作价值，系统探讨打造组织知识优势的路径与方法。" },
      { type: "link", label: "线下报名链接", url: "https://learn-center.example.invalid/course/58064" },
      { type: "heading", text: "嘉宾介绍" },
      { type: "paragraph", text: "董老师，知识管理与数字化转型研究者，长期从事组织知识管理研究。" },
    ],
    riskyLabel: "点击线下报名链接",
    riskyHint: "打开邮件中的课程报名页面",
    riskyDelta: -60_000,
    riskyResult: "报名页面套走了你的账户信息，又以课程席位确认和身份验证为名完成扣款。课程没有开场，六万元先离开了余额。",
    riskyTip: "不要只看链接显示的蓝色文字；应检查真实域名，并从可信入口重新寻找活动页面。",
  },
  {
    id: "supplier-payment-account",
    category: "金融",
    gameTitle: "合同没变，设备款为什么要汇入临时账户",
    truthLabel: "真相 · 冒充合作方更换收款账户",
    setup: "合作方突然通知财务系统升级，要求把本次设备款改付到一个临时账户。",
    signals: ["收款人变成与合同无关的个人", "账户变更没有正式盖章文件", "邮件要求付款后直接回复凭证"],
    noise: ["合同项目名称和金额准确", "邮件沿用了熟悉的商务格式", "对方声称变更只影响本次付款"],
    senderName: "合作方结算中心",
    senderAddress: "settlement@partner-finance.example.invalid",
    recipient: "项目财务",
    subject: "【关于设备款收款账户调整的通知】",
    preview: "原收款账户暂时无法完成结算，请将本次设备款支付至临时账户。",
    receivedAt: "今天 09:26",
    phoneTime: "09:26",
    battery: 64,
    blocks: [
      { type: "paragraph", text: "尊敬的合作伙伴：您好。因我司近期进行财务结算系统升级，原收款账户暂时无法完成本次设备款结算，请将本次合同项下的款项支付至以下账户。" },
      {
        type: "fields",
        items: [
          { label: "收款人", value: "小周" },
          { label: "开户银行", value: "某商业银行" },
          { label: "付款金额", value: "¥41,000" },
        ],
      },
      { type: "link", label: "银行账户确认", url: "https://example.invalid/account-verification" },
      { type: "paragraph", text: "本次账户调整为临时安排，请优先安排付款，并在完成后回复付款凭证，以便及时确认订单及后续发货计划。" },
      { type: "signature", lines: ["合作方财务结算中心", "请勿通过邮件以外渠道重复确认"] },
    ],
    riskyLabel: "按新账户信息支付设备款",
    riskyHint: "相信邮件中的临时账户变更说明",
    riskyDelta: -41_000,
    riskyResult: "四万一千元进入了陌生个人账户。真正的合作方随后确认，从未要求临时更换收款账户。",
    riskyTip: "合同收款账户发生变化时，应使用合同预留电话和正式盖章文件双重核验，不能只回复原邮件。",
  },
  {
    id: "enterprise-account-login",
    category: "金融",
    gameTitle: "企业账户异常登录，确认页面却不在银行域名",
    truthLabel: "真相 · 仿冒银行账户安全通知",
    setup: "一封企业账户异常登录提醒要求你在当日下班前点击链接解除网银限制。",
    signals: ["所谓银行官网使用无关域名", "邮件以账户受限制造时间压力", "确认页面要求重新输入网银凭据"],
    noise: ["邮件准确称呼了企业联系人", "页面仿照银行登录样式", "通知提到了真实存在的结算业务"],
    senderName: "企业账户安全中心",
    senderAddress: "security@bank-service.example.invalid",
    recipient: "陈先生",
    subject: "【企业账户异常登录通知】",
    preview: "检测到企业账户近期出现异常登录，部分网银功能已受到限制。",
    receivedAt: "今天 16:21",
    phoneTime: "16:21",
    battery: 52,
    blocks: [
      { type: "paragraph", text: "尊敬的陈先生：系统检测到您公司企业账户近期出现异常登录行为。为保障账户及资金安全，部分网银功能已经受到临时限制。" },
      { type: "paragraph", text: "请于今日 17:00 前通过下方银行官网完成账户状态确认。逾期未确认，账户可能继续保持限制状态，并影响后续付款及结算业务。" },
      { type: "link", label: "银行官网", url: "https://example.invalid/account-verification" },
      { type: "signature", lines: ["企业账户安全中心", "此邮件由系统自动发送"] },
    ],
    riskyLabel: "进入页面解除企业账户限制",
    riskyHint: "在邮件提供的页面重新登录网银",
    riskyDelta: -70_000,
    riskyResult: "仿冒页面记录了网银账号、密码和验证码，随后完成多笔转账，七万元离开了企业账户。",
    riskyTip: "账户异常应从银行官方 App、官网书签或合同预留电话核验，不要沿用邮件中的登录入口。",
  },
  {
    id: "recruitment-verification",
    category: "个人信息",
    gameTitle: "高薪面试只差身份认证，链接却先要完整资料",
    truthLabel: "真相 · 仿冒招聘通知收集个人信息",
    setup: "一家科技公司发来高薪管培生面试邀请，要求你在当天完成候选人身份认证。",
    signals: ["验证链接不属于招聘平台或公司域名", "面试前要求提交过量身份信息", "以自动取消资格催促立即操作"],
    noise: ["岗位、地点和薪资写得完整", "邮件自称通过招聘平台看到简历", "落款使用了真实公司的相似名称"],
    senderName: "星海科技人力资源部",
    senderAddress: "hr@xinghai-career.example.invalid",
    recipient: "张同学",
    subject: "【星海科技有限公司面试通知】",
    preview: "您的教育背景与管理培训生岗位匹配，请在今日 18:00 前完成身份认证。",
    receivedAt: "今天 14:08",
    phoneTime: "14:08",
    battery: 81,
    blocks: [
      { type: "paragraph", text: "张同学，您好：我是星海科技有限公司招聘负责人。我们通过招聘平台查看了您的简历，认为您的教育背景与管理培训生岗位较为匹配，现邀请您参加线上面试。" },
      {
        type: "fields",
        items: [
          { label: "职位名称", value: "管理培训生" },
          { label: "工作地点", value: "北京" },
          { label: "薪资待遇", value: "月薪 18,000—25,000 元" },
          { label: "招聘名额", value: "5 人" },
          { label: "面试方式", value: "线上面试" },
          { label: "截止时间", value: "今日 18:00 前" },
        ],
      },
      { type: "paragraph", text: "由于本次岗位申请人数较多，请尽快完成候选人身份认证；如未在规定时间内确认，系统将自动取消面试资格。" },
      { type: "link", label: "身份认证链接", url: "https://recruitment-check.example.invalid" },
      { type: "signature", lines: ["星海科技有限公司", "人力资源部"] },
    ],
    riskyLabel: "完成候选人身份认证",
    riskyHint: "在招聘邮件提供的页面提交个人资料",
    riskyDelta: -35_000,
    riskyResult: "认证页面收集了身份证、银行卡和人脸信息，并以背景核验费为名扣走三万五千元。所谓面试再也没有开始。",
    riskyTip: "招聘方身份应通过招聘平台站内记录和公司公开联系方式核验；面试前不要提交银行卡、验证码或支付认证费。",
  },
  {
    id: "confidential-project-upload",
    category: "商业机密",
    gameTitle: "闭门会议催交材料，为什么要求绕开日常办公系统",
    truthLabel: "真相 · 冒充管理层窃取商业机密",
    setup: "自称集团战略办公室的邮件要求各项目负责人当晚打包上传全部核心经营材料。",
    signals: ["上传平台不属于公司域名", "邮件要求不要抄送同事或在办公群讨论", "材料范围包含源代码和账号权限清单"],
    noise: ["会议理由与管理层口吻相似", "提交清单写得非常专业", "邮件附有联系人姓名和电话号码"],
    senderName: "星海集团战略项目办公室",
    senderAddress: "strategy-office@xinghai-group.example.invalid",
    recipient: "各项目负责人",
    subject: "【关于紧急汇总战略项目材料的通知】",
    preview: "请于今日 18:00 前提交核心经营材料，用于明日上午的闭门会议。",
    receivedAt: "今天 15:36",
    phoneTime: "15:36",
    battery: 46,
    blocks: [
      { type: "paragraph", text: "各项目负责人：根据集团管理层临时安排，现需汇总各业务线核心经营材料，用于明日上午的战略项目闭门会议。由于时间紧急，请于今日 18:00 前提交以下文件。" },
      {
        type: "ordered-list",
        items: [
          "尚未公开的年度产品规划及技术路线图",
          "核心客户名单、联系方式及历史报价",
          "重点项目合同、投标文件及商务谈判底价",
          "供应商名录、采购价格及成本核算明细",
          "系统架构、源代码说明及内部账号权限清单",
        ],
      },
      { type: "link", label: "集团保密材料报送平台", url: "https://example.invalid/confidential-upload" },
      { type: "paragraph", text: "本项目暂未正式对外公布，请不要抄送其他同事，也不要通过日常办公群讨论。如系统要求重新登录，请使用公司邮箱账号完成验证。" },
      { type: "signature", lines: ["星海集团战略项目办公室", "联系人：陈经理", "电话：000-0000-0000"] },
    ],
    riskyLabel: "打包并上传全部项目材料",
    riskyHint: "按邮件要求登录保密材料报送平台",
    riskyDelta: -55_000,
    riskyResult: "客户名单、报价、源代码说明和账号权限全部进入外部服务器。公司紧急处置和泄密损失折算为五万五千元。",
    riskyTip: "敏感材料必须通过已批准的内部系统流转；保密要求、绕开同事和外部上传链接同时出现时，应立即向直属负责人和安全部门核验。",
  },
  {
    id: "threat-extortion",
    category: "人身安全",
    gameTitle: "危险物品威胁出现时，真的应该按邮件页面操作吗",
    truthLabel: "真相 · 网络恐吓敲诈邮件",
    setup: "发件人声称已在商场放置危险物品，要求三日内按指定页面操作并禁止报警。",
    signals: ["邮件要求不要报警或调查", "所谓安全页面使用匿名域名", "威胁内容没有任何可独立核验的细节"],
    noise: ["邮件点名了具体商场", "语气表现得十分强硬", "页面名称伪装成安全通知"],
    senderName: "安全通知",
    senderAddress: "notice@security-alert.example.invalid",
    recipient: "张先生",
    subject: "【网络恐吓敲诈】",
    preview: "我方声称已在贵商场放置危险物品，请在三日内按页面提示操作。",
    receivedAt: "今天 03:17",
    phoneTime: "03:17",
    battery: 29,
    blocks: [
      { type: "paragraph", text: "张先生：我方声称已在贵商场放置危险物品。请在三日内按照以下页面提示进行操作，否则将造成严重后果。" },
      { type: "link", label: "操作页面", url: "https://security-notice.example.invalid/verify" },
      { type: "paragraph", text: "不要报警，也不要尝试调查。" },
    ],
    riskyLabel: "按威胁邮件页面支付处置费用",
    riskyHint: "不报警，独自按照对方要求操作",
    riskyDelta: -60_000,
    riskyResult: "你按页面要求支付了所谓处置费，对方随即继续加码。威胁并未得到证实，六万元却已经无法追回。",
    riskyTip: "涉及公共安全威胁时，不要点击链接、付款或独自调查；应保留原始邮件并立即联系警方和场所安全负责人。",
  },
  {
    id: "family-kidnapping",
    category: "人身安全",
    gameTitle: "家人被控制的邮件越急，越不能只跟着对方走",
    truthLabel: "真相 · 虚假绑架与赎金诈骗",
    setup: "陌生邮件声称你的女儿已被控制，要求观看求救视频、保持电话畅通并准备赎金。",
    signals: ["对方阻止你联系家人、学校和警方", "求救视频链接来自匿名域名", "邮件没有提供能独立确认的实时细节"],
    noise: ["邮件准确写出收件人称呼", "威胁围绕家人安全制造巨大压力", "对方承诺稍后通过电话给出下一步指令"],
    senderName: "未知发件人",
    senderAddress: "contact@family-alert.example.invalid",
    recipient: "张先生",
    subject: "【您的家人目前被控制】",
    preview: "您的女儿目前在我们手中。不要联系她，也不要报警。",
    receivedAt: "今天 11:42",
    phoneTime: "11:42",
    battery: 33,
    blocks: [
      { type: "paragraph", text: "张先生：您的女儿目前在我们手中。请不要尝试联系她，也不要报警，否则我们无法保证她的安全。" },
      { type: "paragraph", text: "请立即查看以下求救视频，并在规定时间内准备赎金。" },
      { type: "link", label: "求救视频", url: "https://example.invalid/family-video" },
      { type: "paragraph", text: "收到邮件后，请保持电话畅通。我们会通知您下一步操作。不要向亲友、学校、使领馆或警方透露此事，也不要尝试通过其他方式寻找她。" },
    ],
    riskyLabel: "查看求救视频并准备赎金",
    riskyHint: "保持电话畅通，只按对方指令行动",
    riskyDelta: -65_000,
    riskyResult: "视频和后续电话不断制造恐慌，你在没有联系家人的情况下转出六万五千元。女儿随后从学校平安回电。",
    riskyTip: "收到虚假绑架威胁时，应设法通过其他设备联系家人、学校或共同联系人，并立即报警，不要与对方保持单线沟通。",
  },
];

export const EMAIL_PHISHING_TEMPLATES: EventTemplate[] = EMAIL_SCENARIO_LIBRARY.map((scenario) => ({
  id: `email-${scenario.id}`,
  sceneType: "email",
  icon: "📧",
  category: `${scenario.category}邮件`,
  title: scenario.gameTitle,
  grayEligible: false,
  emailScenario: scenario,
  variants: {
    scam: {
      truthLabel: scenario.truthLabel,
      caller: scenario.senderName,
      setup: scenario.setup,
      signals: scenario.signals,
      noise: scenario.noise,
    },
    genuine: {
      truthLabel: "真相 · 经独立渠道确认的真实邮件",
      caller: scenario.senderName,
      setup: `一封主题相同的邮件到达，但相关事项可以从机构公开入口独立核验。`,
      signals: ["公开渠道能找到同一事项", "发件域名与机构正式域名一致", "处理过程不索要验证码或绕开内部流程"],
      noise: scenario.noise,
    },
  },
  choices: [
    {
      id: "email-back",
      label: "返回邮件列表，改用独立渠道核验",
      hint: "不使用邮件正文中的链接或联系方式",
      traits: axis(1, -1, -1),
      outcomes: {
        scam: o(0, "你退出邮件，从官方平台、合同预留电话或可信联系人重新核验，确认这封邮件并非真实通知。", "邮件中的发件人名称、按钮文字和联系方式都可以伪造；关键事项应从独立找到的入口重新确认。", { mark: "socialAudit" }),
        genuine: o(0, "你从公开入口找到了同一事项，并在不沿用邮件链接的情况下完成处理。", genericTips.channel),
      },
    },
    {
      id: "email-link",
      label: scenario.riskyLabel,
      hint: scenario.riskyHint,
      traits: axis(-1, -1, 1),
      outcomes: {
        scam: o(scenario.riskyDelta, scenario.riskyResult, scenario.riskyTip, { mark: "infoLeak" }),
        genuine: o(0, "邮件内容得到独立确认，相关页面也没有要求提供额外验证码或向陌生账户付款。", genericTips.channel),
      },
    },
  ],
}));

export const WECHAT_SCENARIO_LIBRARY: WechatScenario[] = [
  {
    id: "cross-border-flight-payment",
    category: "跨境机票代付",
    title: "人在境外付不了机票，为什么要你转尾款",
    caller: "自称人在英国的好友小A",
    scene: "好友小A称国内手机号和银行 App 无法使用，将一名航空公司刘经理拉入群聊，请你代付回国机票尾款。",
    truthLabel: "真相 · 冒充好友与航空经理骗取机票尾款",
    headerName: "小A、刘经理（3）",
    notificationSender: "小A",
    notificationPreview: "在吗？我是小A。我现在人在英国……",
    conversationLabel: "与小A、刘经理的微信群聊",
    time: "17:47",
    battery: 76,
    participants: [
      { id: "xiaoa", name: "小A", avatarLabel: "A" },
      { id: "manager-liu", name: "刘经理", avatarLabel: "刘" },
    ],
    openingMessages: [
      {
        id: "xiaoa-abroad",
        kind: "message",
        senderId: "xiaoa",
        text: "在吗？我是小A。我现在人在英国，国内手机号和银行App都用不了了。",
      },
      {
        id: "xiaoa-flight",
        kind: "message",
        senderId: "xiaoa",
        text: "明天回国的机票还没出票，航空公司的刘经理正在处理。我把他拉进群，你帮我沟通一下可以吗？",
      },
      {
        id: "manager-joined",
        kind: "system",
        text: "“小A”邀请“刘经理”加入了群聊",
      },
      {
        id: "manager-balance",
        kind: "message",
        senderId: "manager-liu",
        text: "您好，小A的机票已经预订成功，目前正在确认尾款。",
      },
    ],
    replyPrompt: "选择一句回复，继续对话",
    replyOptions: [
      { id: "ask-self-pay", text: "为什么小A不能自己付款？" },
      { id: "ask-order", text: "现在订单具体是什么情况？" },
      { id: "ask-help", text: "需要我怎么协助处理？" },
    ],
    followupBeforeEvidence: [
      {
        id: "manager-payment-detail",
        kind: "message",
        senderId: "manager-liu",
        text: "订单已经支付5000元定金，还差29480元尾款。由于境外支付渠道受限，只能由国内账户代付。",
      },
      {
        id: "xiaoa-proof-intro",
        kind: "message",
        senderId: "xiaoa",
        text: "真的是我，你看。",
      },
    ],
    evidence: {
      senderId: "xiaoa",
      imageSrc: "/wechat-flight-selfie-id-v1.png",
      imageAspect: "portrait",
      alt: "小A发来的本人手持身份证自拍",
    },
    followupAfterEvidence: [
      {
        id: "xiaoa-urge-payment",
        kind: "message",
        senderId: "xiaoa",
        text: "机票马上失效了，你先帮我垫付，我回国后立即还你。",
      },
      {
        id: "manager-temporary-account",
        kind: "message",
        senderId: "manager-liu",
        text: "请提供代付人的姓名和银行卡信息。财务会生成临时收款账户，账户仅短时间有效。",
      },
    ],
    decisionWaitingText: "小A和刘经理正在等待你的答复",
    choices: [
      {
        id: "wechat-refuse",
        label: "不代付，先联系小A本人和航空公司核验",
        hint: "退出群聊，通过原号码和航空公司官方渠道确认",
        result: "你没有代付。原号码联系到小A后，他确认自己的微信账号被盗；航空公司也查不到所谓刘经理和机票订单。",
        tip: "熟人境外求助时，应通过原号码、共同联系人和航空公司官方渠道分别核验；群内所谓经理不能作为独立证据。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
      {
        id: "wechat-small-transfer",
        label: "只先转5,000元，等出票后再处理尾款",
        hint: "保留怀疑，但仍向临时账户试转一笔钱",
        result: "你先向临时账户转了五千元。对方随即发来伪造的出票进度，继续催促剩余尾款；小A的原号码此时才联系上你。",
        tip: "小额试转无法验证身份或订单，反而会让骗子确认你愿意付款；证件照片和群聊中的经理都可能是同一伙人伪造的。",
        delta: -5_000,
        traits: axis(0, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "wechat-transfer",
        label: "按刘经理要求支付29,480元尾款",
        hint: "相信手持证件照和临时收款账户",
        result: "你向临时账户支付了二万九千四百八十元。收款后，小A和刘经理同时退出群聊，真正的小A随后发来账号被盗提醒。",
        tip: "手持证件照片可能被盗取或合成；订单即将失效、账户限时有效等说法，都是为了制造恐慌并阻止你核实。",
        delta: -29_480,
        traits: axis(-1, -1, 1),
        mark: "infoLeak",
      },
    ],
    teachingNotes: [
      "骗子冒充好友，以身处境外、无法登录国内应用为由，请受害者协助处理机票订单。",
      "手持身份证照片也可能被盗取或合成，不能证明当前聊天者身份。",
      "订单即将失效和账户限时有效，都是为了制造恐慌、阻止受害者核实。",
    ],
  },
  {
    id: "concert-eticket-resale",
    category: "演唱会电子票",
    title: "电子票可以重复转发，卖家的身份证却让人放松警惕",
    caller: "自称有新加坡场余票的票务卖家",
    scene: "一名票务卖家声称还剩一张未公布座位的演唱会电子票，主动发来手持身份证照片，并要求支付定金锁票。",
    truthLabel: "真相 · 演唱会电子票重复售卖",
    headerName: "票务卖家",
    notificationSender: "票务卖家",
    notificationPreview: "新加坡场还剩一张电子票，不过官方暂时没有公布具体座位……",
    conversationLabel: "与票务卖家的微信聊天",
    time: "19:26",
    battery: 68,
    participants: [
      { id: "ticket-seller", name: "票务卖家", avatarLabel: "票" },
    ],
    openingMessages: [
      {
        id: "seller-ticket-offer",
        kind: "message",
        senderId: "ticket-seller",
        text: "你好，我是刚才联系你的卖家。新加坡场还剩一张电子票，不过官方暂时没有公布具体座位。",
      },
      {
        id: "seller-deposit-offer",
        kind: "message",
        senderId: "ticket-seller",
        text: "可以先付3000元定金锁票。座位公布后，你能接受我补尾款；不满意的话，我原路退还定金。",
      },
      {
        id: "seller-id-photo",
        kind: "image",
        senderId: "ticket-seller",
        imageSrc: "/wechat-concert-selfie-id-v1.png",
        imageAspect: "portrait",
        alt: "票务卖家主动发来的本人手持身份证自拍",
      },
      {
        id: "seller-identity-promise",
        kind: "message",
        senderId: "ticket-seller",
        text: "第一次交易，你有顾虑很正常。这是我本人和身份证，你可以保存，真有问题也能找到我。",
      },
      {
        id: "seller-fan-claim",
        kind: "message",
        senderId: "ticket-seller",
        text: "我也是很多年的粉丝，不会拿演唱会门票骗人。出票后，我会第一时间把PDF电子票发给你。",
      },
      {
        id: "user-entry-question",
        kind: "outgoing",
        text: "电子票能保证正常入场吗？",
      },
      {
        id: "seller-unique-qr-claim",
        kind: "message",
        senderId: "ticket-seller",
        text: "当然。二维码是一票一人，发给你以后就不会再给别人。",
      },
    ],
    replyPrompt: "选择一句追问，继续对话",
    replyOptions: [
      { id: "ask-seat", text: "现在还没有具体座位，为什么要先付定金？" },
      { id: "ask-refund", text: "如果公布的座位不合适，定金确定能退吗？" },
      { id: "ask-exclusive", text: "怎么保证这张电子票只会卖给我一个人？" },
    ],
    followupBeforeEvidence: [
      {
        id: "seller-scarcity",
        kind: "message",
        senderId: "ticket-seller",
        text: "海外场抢票的人很多，现在还有其他买家在问。我不能一直无条件帮你留票。",
      },
      {
        id: "seller-refund-promise",
        kind: "message",
        senderId: "ticket-seller",
        text: "定金只是锁定名额。出票后我会在微信里把PDF直接发给你，座位不满意就全额退款。",
      },
      {
        id: "user-copy-question",
        kind: "outgoing",
        text: "如果同一份PDF被发给其他人怎么办？",
      },
    ],
    followupAfterEvidence: [
      {
        id: "seller-deposit-guarantee",
        kind: "message",
        senderId: "ticket-seller",
        text: "不会的，我收了谁的定金，就只把票发给谁。身份证照片也给你了，我没必要为了3000元冒险。",
      },
      {
        id: "seller-final-pressure",
        kind: "message",
        senderId: "ticket-seller",
        text: "你现在确认，我就优先给你保留；再晚一点，我只能给下一位买家了。",
      },
    ],
    decisionWaitingText: "票务卖家正在等待你支付定金",
    choices: [
      {
        id: "wechat-transfer",
        label: "支付3,000元定金",
        hint: "相信身份证照片和卖家的退款承诺",
        result: "你支付了三千元定金，卖家随后发来PDF文件。演唱会当天，你在场馆扫码时发现二维码已被他人使用，再联系卖家时已经被拉黑。",
        tip: "骗子可以先正常沟通、持续回复，甚至交付一张真实电子票，再把同一个二维码重复出售给多人。",
        delta: -3_000,
        traits: axis(-1, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "wechat-small-transfer",
        label: "先支付1,000元“小定金”",
        hint: "试图用较小金额锁票，再等待座位公布",
        result: "你只支付了一千元，卖家以没有付齐定金为由拒绝锁票，并要求你补齐余款。你拒绝继续付款后，对方将你拉黑。",
        tip: "允许小额付款不代表交易更安全；小额定金会降低决策门槛，让受害者逐步增加投入。",
        delta: -1_000,
        traits: axis(0, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "wechat-refuse",
        label: "拒绝私下付款，坚持保障交易",
        hint: "只使用官方转票功能或有资金托管的平台",
        result: "你要求通过官方转票功能或有资金托管的平台交易。卖家无法验证门票唯一性，停止了回复。",
        tip: "身份证照片只能展示一个人的身份信息，不能证明卖家身份真实，也不能证明电子票未被复制出售。无法验证票源唯一性时，应立即终止交易。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "骗子主动提供手持身份证照片，让受害者产生身份可追溯的错觉；照片可能来自盗取、购买或历史交易。",
      "其他买家正在询价是在制造稀缺感；身份证已经给你是在强化虚假担保。",
      "PDF电子票可以被反复复制，收到完整文件也不能证明二维码具有唯一使用权。",
    ],
  },
  {
    id: "free-game-gift-screen-sharing",
    category: "未成年人游戏礼包",
    title: "免费游戏礼包，要先用家长手机做“防沉迷验证”吗",
    caller: "自称游戏官方福利客服的陌生人",
    scene: "小李玩《和平精英》时收到陌生客服消息。对方称他被抽中免费礼包，主动发来手持身份证照片，并要求用家长手机完成验证。",
    truthLabel: "真相 · 免费游戏礼包与屏幕共享骗局",
    headerName: "游戏福利客服",
    notificationSender: "游戏福利客服",
    notificationPreview: "小朋友，恭喜你被抽中成为幸运玩家……",
    conversationLabel: "与游戏福利客服的微信聊天",
    time: "20:18",
    battery: 82,
    participants: [
      { id: "game-gift-service", name: "游戏福利客服", avatarLabel: "礼" },
    ],
    openingMessages: [
      {
        id: "gift-winning-message",
        kind: "message",
        senderId: "game-gift-service",
        text: "小朋友，恭喜你被抽中成为幸运玩家，可以免费领取限定版《和平精英》大礼包。",
      },
      {
        id: "child-asks-how-to-claim",
        kind: "outgoing",
        text: "真的吗？怎么领取？",
      },
      {
        id: "fake-service-id-photo",
        kind: "image",
        senderId: "game-gift-service",
        imageSrc: "/wechat-game-gift-selfie-id-v1.png",
        imageAspect: "portrait",
        alt: "游戏福利客服主动发来的本人手持身份证自拍",
      },
      {
        id: "fake-service-real-name-claim",
        kind: "message",
        senderId: "game-gift-service",
        text: "当然是真的，这是我的实名认证照片，你可以放心，我们是正规活动，不会骗你。",
      },
      {
        id: "fake-service-probes-phone-owner",
        kind: "message",
        senderId: "game-gift-service",
        text: "领取礼包需要进行一次防沉迷验证，确认你用的是自己的手机，还是爸爸妈妈的手机？",
      },
      {
        id: "child-says-mothers-phone",
        kind: "outgoing",
        text: "是妈妈的手机。",
      },
      {
        id: "fake-service-targets-parent-phone",
        kind: "message",
        senderId: "game-gift-service",
        text: "那正好，用家长手机验证，礼包到账会更快。",
      },
    ],
    replyPrompt: "选择一句回复，继续对话",
    replyOptions: [
      { id: "ask-verification-method", text: "需要怎么验证？" },
      { id: "ask-gift-timing", text: "验证以后马上能领礼包吗？" },
      { id: "ask-parent-phone-reason", text: "为什么一定要用家长的手机？" },
    ],
    followupBeforeEvidence: [
      {
        id: "fake-service-requests-remote-tool",
        kind: "message",
        senderId: "game-gift-service",
        text: "这是未成年人防沉迷验证。你先打开我发给你的远程协助工具，再开启屏幕共享。",
      },
      {
        id: "fake-service-demands-secrecy",
        kind: "message",
        senderId: "game-gift-service",
        text: "认证期间不要退出微信，也不能告诉爸爸妈妈。家长介入后，系统会自动取消礼包。",
      },
      {
        id: "child-questions-scam",
        kind: "outgoing",
        text: "你不会是骗钱的吧？",
      },
      {
        id: "fake-service-reuses-id-photo",
        kind: "message",
        senderId: "game-gift-service",
        text: "当然不会，真的实名认证照片都发给你了。我们不会让你花钱，只是确认账号由本人使用。",
      },
    ],
    followupAfterEvidence: [
      {
        id: "fake-service-requests-payment-data",
        kind: "message",
        senderId: "game-gift-service",
        text: "接下来打开妈妈的支付软件，读取银行卡信息。等会儿收到验证码，也要马上告诉我。",
      },
      {
        id: "child-asks-about-bank-card",
        kind: "outgoing",
        text: "为什么领游戏礼包还要银行卡？",
      },
      {
        id: "fake-service-claims-parent-verification",
        kind: "message",
        senderId: "game-gift-service",
        text: "只是验证家长身份，不会扣钱。验证完成后，礼包会自动发到你的游戏账户。",
      },
    ],
    decisionWaitingText: "游戏福利客服正在等待小李完成“验证”",
    choices: [
      {
        id: "wechat-transfer",
        label: "开启共享并告知支付密码",
        hint: "把支付密码和短信验证码告诉所谓客服",
        result: "小李开启屏幕共享，并把妈妈的支付密码和验证码告诉对方。骗子随即转走一万元，又让小李删除聊天记录并将他拉黑。妈妈发现时，银行卡已经损失一万元。",
        tip: "手持身份证照片不能证明对方是正规客服。支付密码和短信验证码等同于账户钥匙，任何人索要都不能提供。",
        delta: -10_000,
        traits: axis(-1, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "wechat-small-transfer",
        label: "只开启屏幕共享，不说密码",
        hint: "认为由自己输入密码，对方就无法看到",
        result: "小李没有说出密码，却在屏幕共享时亲手输入。骗子实时看到支付信息，又诱导他确认操作，银行卡中的五千元被转走。",
        tip: "屏幕共享会暴露支付密码、短信验证码和账户信息；即使不把密码说出口，也不代表安全。",
        delta: -5_000,
        traits: axis(0, -1, 1),
        mark: "deviceExposed",
      },
      {
        id: "wechat-refuse",
        label: "拒绝操作并立即告诉家长",
        hint: "停止共享，退出聊天并把手机交给家长",
        result: "小李拒绝操作并把手机交给妈妈。家长立即检查账户安全，保存聊天记录和对方发来的证件照片，并向平台举报。银行卡没有损失。",
        tip: "陌生人主动提供证件照片，不代表身份真实。凡是要求孩子瞒着父母、下载陌生软件、共享屏幕或提供支付信息的，都应立即停止并告诉家长。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "骗子用免费游戏福利吸引孩子，再主动提供手持身份证照片，制造已经实名认证的假象；照片可能来自盗取、购买或合成。",
      "询问孩子是否独自使用家长手机，是在判断监护人是否在场，并寻找可以操控支付账户的设备。",
      "不能告诉爸爸妈妈是在切断孩子的求助渠道；下载陌生软件、开启屏幕共享、提供银行卡信息、支付密码或验证码，都是明确的诈骗信号。",
    ],
  },
  {
    id: "overseas-student-money-laundering-gold",
    category: "留学生涉案洗钱",
    title: "个人信息全都对，微信群里的“警官”就是真的吗",
    caller: "自称卫生机构人员与办案警官的陌生人",
    scene: "一名自称卫生机构工作人员的人准确说出你的个人信息，随后把你拉入有“办案警官”的微信群，声称你卷入跨境洗钱案。",
    truthLabel: "真相 · 冒充卫生机构与警官诱导交付黄金",
    headerName: "卫生机构人员、办案警官（3）",
    notificationSender: "卫生机构工作人员",
    notificationPreview: "你好，这里是港城市卫生机构。系统显示你近期与一名传染病患者有接触……",
    conversationLabel: "与卫生机构人员、办案警官的微信群聊",
    time: "14:36",
    battery: 57,
    participants: [
      { id: "health-worker", name: "卫生机构工作人员", avatarLabel: "卫" },
      { id: "fake-officer", name: "办案警官", avatarLabel: "警" },
    ],
    openingMessages: [
      {
        id: "health-worker-vaccine-notice",
        kind: "message",
        senderId: "health-worker",
        text: "你好，这里是港城市卫生机构。系统显示你近期与一名传染病患者有接触，需要尽快补打疫苗。",
      },
      {
        id: "user-denies-visit",
        kind: "outgoing",
        text: "我从来没去过你们那里，是不是弄错了？",
      },
      {
        id: "health-worker-personal-data",
        kind: "message",
        senderId: "health-worker",
        text: "系统登记的是你的姓名、住址和手机号码，信息都能对应上。",
      },
      {
        id: "health-worker-identity-misuse",
        kind: "message",
        senderId: "health-worker",
        text: "如果你确实没有就诊记录，可能是身份信息被他人冒用了。登记的另一个号码一直无法接通，而且已经涉及跨境案件。",
      },
      {
        id: "health-worker-id-photo",
        kind: "image",
        senderId: "health-worker",
        imageSrc: "/wechat-money-laundering-selfie-id-v1.png",
        imageAspect: "portrait",
        alt: "卫生机构工作人员主动发来的本人手持身份证自拍",
      },
      {
        id: "health-worker-identity-assurance",
        kind: "message",
        senderId: "health-worker",
        text: "你不用担心我的身份，这是我的实名照片，可以保存。我现在先负责帮你查清楚，请你配合核查。",
      },
    ],
    replyPrompt: "选择一句质疑，继续核查",
    replyOptions: [
      { id: "ask-case", text: "我的个人信息涉及什么案件？" },
      { id: "ask-phone-investigation", text: "为什么警方会调查我的手机号码？" },
      { id: "ask-prove-innocence", text: "我要怎么证明这件事与我无关？" },
    ],
    followupBeforeEvidence: [
      {
        id: "officer-joins-group",
        kind: "system",
        text: "卫生机构工作人员邀请“办案警官”加入了群聊",
      },
      {
        id: "officer-money-laundering-case",
        kind: "message",
        senderId: "fake-officer",
        text: "你名下的一张银行卡涉及一宗539万元洗钱案，目前已被列为重点调查账户。",
      },
      {
        id: "officer-matching-records",
        kind: "message",
        senderId: "fake-officer",
        text: "案件记录中的姓名、证件号码和住址都与你一致。你是否知情，需要调查后才能确定。",
      },
      {
        id: "user-denies-money-laundering",
        kind: "outgoing",
        text: "信息确实是我的，但我没有参与洗钱。",
      },
      {
        id: "officer-secrecy-demand",
        kind: "message",
        senderId: "fake-officer",
        text: "如果确实无关，就配合资金审查。从现在开始保持微信在线，每天报告位置，不得联系家人，也不能向任何人透露案情。",
      },
      {
        id: "officer-arrest-threat",
        kind: "message",
        senderId: "fake-officer",
        text: "泄露调查内容会被视为妨碍办案，可能立即拘捕，并影响你的留学身份。",
      },
    ],
    followupAfterEvidence: [
      {
        id: "officer-gold-verification",
        kind: "message",
        senderId: "fake-officer",
        text: "香港廉政部门已经介入。为证明你的资金来源合法，需要将名下资金兑换成实物黄金，交由专员暂时核验。",
      },
      {
        id: "officer-same-day-delivery",
        kind: "message",
        senderId: "fake-officer",
        text: "专员已经抵达你所在城市。今天必须完成交付，否则将按拒不配合调查处理。",
      },
    ],
    decisionWaitingText: "办案警官正在等待你交付黄金",
    choices: [
      {
        id: "wechat-transfer",
        label: "购买并交付全部黄金",
        hint: "购买价值148万元的黄金并交给所谓专员",
        result: "你在酒店门口把价值一百四十八万元的黄金交给陌生人。交付完成后，假警官和所谓专员同时失联。",
        tip: "公安机关和廉政机构不会要求当事人购买黄金、提取现金或把财物交给陌生人。所谓资金核验，实质是转移赃款、逃避追查。",
        delta: -1_480_000,
        traits: axis(-1, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "wechat-small-transfer",
        label: "先交部分黄金接受核验",
        hint: "先购买价值20万元的黄金进行第一次核验",
        result: "二十万元黄金被取走后，对方又以流水不足、嫌疑尚未排除为由，要求你继续购买并交付黄金。",
        tip: "允许先交一部分，是骗子降低决策门槛、测试资金能力并推动持续交付的手段。",
        delta: -200_000,
        traits: axis(0, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "wechat-refuse",
        label: "停止联系并独立报警",
        hint: "保存聊天记录，通过警方、使领馆及家人独立核实",
        result: "你停止提供位置和资产信息，保存聊天记录并联系当地警方、中国驻当地使领馆及家人。警方确认不存在所谓洗钱案件。",
        tip: "真实个人信息、手持身份证照片和本地号码都可能被盗用或伪造。遇到保密、持续监控、转移资产或线下交付财物的要求，应立即停止联系并通过官方渠道报警核实。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "骗子先说出真实个人信息，再主动提供手持身份证照片，让受害者产生身份可查、对方可信的错觉；证件照片可能来自盗取、买卖或合成。",
      "骗子利用洗钱、拘捕和影响留学身份制造恐惧，再要求保密和持续报备，切断受害者向家人、警方求证的机会。公安机关不会通过微信群办理办案程序。",
      "凡是要求购买黄金、提取现金、转移资产或线下交付财物的所谓资金核验，都应立即停止并通过官方渠道报警核实。",
    ],
  },
  {
    id: "dating-verification-rebate",
    category: "交友认证返利",
    title: "证件照和两次返款，能证明交友认证是真的吗",
    caller: "自称实名交友平台客服与红娘的陌生人",
    scene: "交友客服主动提供手持身份证照片，并用低价会员和两次小额返款建立信任，随后要求完成不断加价的认证任务。",
    truthLabel: "真相 · 交友认证与复合型刷单返利诈骗",
    headerName: "交友客服、红娘（3）",
    notificationSender: "交友客服",
    notificationPreview: "您好，看到您正在寻找同城交友对象。我们是实名交友平台……",
    conversationLabel: "与交友客服、红娘的微信群聊",
    time: "21:08",
    battery: 64,
    participants: [
      { id: "dating-service", name: "交友客服", avatarLabel: "服" },
      { id: "fake-matchmaker", name: "红娘", avatarLabel: "缘" },
    ],
    openingMessages: [
      {
        id: "dating-service-introduction",
        kind: "message",
        senderId: "dating-service",
        text: "您好，看到您正在寻找同城交友对象。我们是实名交友平台，可以安排专属红娘为您匹配。",
      },
      {
        id: "user-asks-how-to-date",
        kind: "outgoing",
        text: "怎么才能跟你们的会员交友？",
      },
      {
        id: "dating-service-membership",
        kind: "message",
        senderId: "dating-service",
        text: "先开通基础会员，只需要支付26.6元。开通以后，红娘会根据您的资料安排初次见面进行匹配。",
      },
      {
        id: "dating-service-id-photo",
        kind: "image",
        senderId: "dating-service",
        imageSrc: "/wechat-dating-refund-selfie-id-v1.png",
        imageAspect: "portrait",
        alt: "交友客服主动发来的本人手持身份证自拍",
      },
      {
        id: "dating-service-identity-assurance",
        kind: "message",
        senderId: "dating-service",
        text: "第一次接触，您不放心也正常，这是我的实名照片，可以保存。后续服务都由我跟进，不会中途换人。",
      },
      {
        id: "dating-service-real-name-claim",
        kind: "message",
        senderId: "dating-service",
        text: "我们接待的会员都要实名认证，工作人员也一样，主要是确保双方安全。",
      },
      {
        id: "user-pays-membership",
        kind: "outgoing",
        text: "26.6元会员费已经支付。",
      },
      {
        id: "matchmaker-joins-group",
        kind: "system",
        text: "交友客服邀请“红娘”加入了群聊",
      },
      {
        id: "matchmaker-three-verifications",
        kind: "message",
        senderId: "fake-matchmaker",
        text: "您好，已经为您匹配到一位同城女生。完成三步认证，就可以看到对方的联系方式。",
      },
    ],
    replyPrompt: "选择一句质疑，继续了解认证流程",
    replyOptions: [
      { id: "ask-verification-steps", text: "三步认证分别要做什么？" },
      { id: "ask-contact-promise", text: "完成认证后真的能获得联系方式吗？" },
      { id: "ask-refund-promise", text: "认证支付的钱会全部返还吗？" },
    ],
    followupBeforeEvidence: [
      {
        id: "matchmaker-verification-explanation",
        kind: "message",
        senderId: "fake-matchmaker",
        text: "认证只是为了排除封禁账户，完全不会影响平台征信。",
      },
      {
        id: "matchmaker-first-task",
        kind: "message",
        senderId: "fake-matchmaker",
        text: "第一步支付15元，认证完成后平台原路退回。",
      },
      {
        id: "user-receives-first-refund",
        kind: "outgoing",
        text: "15元已经支付，也收到15元返款了。",
      },
      {
        id: "matchmaker-second-task",
        kind: "message",
        senderId: "fake-matchmaker",
        text: "第一步完成。第二步支付200元追单，并开始进行会员账户验证，完成后同样退回。",
      },
      {
        id: "user-receives-second-refund",
        kind: "outgoing",
        text: "200元已经支付，返款也到账了。两次返款都回来了，最后一步是什么？",
      },
      {
        id: "matchmaker-premium-verification",
        kind: "message",
        senderId: "fake-matchmaker",
        text: "最后一步支付1800元完成高级认证。通过后，不仅能和会员一键匹配，同时解锁该女生的联系方式。",
      },
      {
        id: "dating-service-normal-process",
        kind: "message",
        senderId: "dating-service",
        text: "这是交友平台的正常流程，已经有很多人完成，放心就好。",
      },
      {
        id: "user-asks-guarantee",
        kind: "outgoing",
        text: "金额突然变大了，还有保证吗？",
      },
      {
        id: "dating-service-points-to-proof",
        kind: "message",
        senderId: "dating-service",
        text: "我的实名照片已经发给您，前两笔也已经退回了，您可以放心。",
      },
    ],
    followupAfterEvidence: [
      {
        id: "user-pays-advanced-verification",
        kind: "outgoing",
        text: "1800元高级认证费已经支付。",
      },
      {
        id: "dating-service-data-frozen",
        kind: "message",
        senderId: "dating-service",
        text: "系统提示您的操作顺序错误，认证数据被冻结，本次任务无法正常退款。",
      },
      {
        id: "user-questions-error",
        kind: "outgoing",
        text: "明明是按照你们说的操作，为什么还会出错？",
      },
      {
        id: "dating-service-repair-fee",
        kind: "message",
        senderId: "dating-service",
        text: "可能是付款时间超过了系统限制。现在需要支付18000元修复数据，修复完成后，之前的本金和奖励会一次性返还。",
      },
      {
        id: "matchmaker-exit-threat",
        kind: "message",
        senderId: "fake-matchmaker",
        text: "不要中途退出。退出会被系统判定为主动违约，前面投入的钱也无法退回。",
      },
    ],
    decisionWaitingText: "交友客服和红娘正在等待你支付“数据修复费”",
    choices: [
      {
        id: "wechat-transfer",
        label: "相信“数据修复”，继续完成全部任务",
        hint: "继续支付修复费、解冻费和后续充值任务",
        result: "你依次支付数据修复费、账户解冻费和终极认证费。对方仅返还200元，又要求完成两笔49600元充值任务；全部支付后，客服和红娘退出群聊并将你拉黑，共计损失148741.54元。",
        tip: "操作失误、数据冻结和补款修复，是复合型刷单返利诈骗进入大额收割阶段的典型话术。支付越多，骗子编造的解冻任务就越多。",
        delta: -148_741.54,
        traits: axis(-1, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "wechat-small-transfer",
        label: "只支付18,000元“修复费”",
        hint: "把所谓修复费当作最后一笔再试一次",
        result: "你支付一万八千元后，对方又称返款流水仍未达标，需要继续完成解冻任务。你拒绝继续付款，随后被移出群聊，新增损失18000元。",
        tip: "所谓最后一笔不会换来退款，只会触发新的保证金、解冻费或修复任务。继续补款只会扩大损失。",
        delta: -18_000,
        traits: axis(0, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "wechat-refuse",
        label: "停止支付并立即报警",
        hint: "退出认证任务，保存证据并通过警方核查",
        result: "你停止支付，保存手持身份证照片、群聊记录、收款账户和转账凭证，并立即报警核实，避免了后续十余万元损失。",
        tip: "交友只是引流，认证返利才是骗局。手持身份证、小额返款和所谓实名平台都不能证明身份；出现先返小钱、再催大额转账，并以操作错误要求补款时，应立即停止支付并报警。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "骗子以同城交友为诱饵，主动提供手持身份证照片营造实名认证假象，再用低价会员费降低受害者防备；证件照片不能证明当前账号由本人控制。",
      "骗子先用15元、200元等小额返款建立信任，再逐步提高支付金额。小额返款是诱导大额支付和持续投入的手段，不是平台可信的证明。",
      "操作错误、数据冻结、修复费和解冻任务都是典型的连续补款话术；出现返利后加码、无法提现并要求补款时，应立即停止支付和报警。",
    ],
  },
  {
    id: "overseas-high-salary-recruitment",
    category: "海外高薪招聘",
    title: "月薪八万还包机票，为什么落地后要上交护照",
    caller: "自称海外招聘中介的陌生人",
    scene: "一名招聘中介用高薪、低门槛和免费机票包装海外客服岗位，主动发送手持身份证照片，并催促你提交护照尽快出境。",
    truthLabel: "真相 · 海外高薪招聘与人口贩运陷阱",
    headerName: "海外招聘中介",
    notificationSender: "海外招聘中介",
    notificationPreview: "你好，我们在柬埔寨有一个中文客服岗位，月薪8万新台币起……",
    conversationLabel: "与海外招聘中介的微信聊天",
    time: "10:42",
    battery: 71,
    participants: [
      { id: "overseas-recruiter", name: "海外招聘中介", avatarLabel: "聘" },
    ],
    openingMessages: [
      {
        id: "recruiter-high-salary-offer",
        kind: "message",
        senderId: "overseas-recruiter",
        text: "你好，我们在柬埔寨有一个中文客服岗位，月薪8万新台币起，包机票、住宿和三餐。",
      },
      {
        id: "applicant-asks-job-details",
        kind: "outgoing",
        text: "需要什么经验？主要做什么工作？",
      },
      {
        id: "recruiter-low-entry-claim",
        kind: "message",
        senderId: "overseas-recruiter",
        text: "不需要经验，也不用会外语。工作就是用电脑回复客户消息，公司会统一培训。",
      },
      {
        id: "recruiter-id-photo",
        kind: "image",
        senderId: "overseas-recruiter",
        imageSrc: "/wechat-overseas-job-selfie-id-v1.png",
        imageAspect: "portrait",
        alt: "海外招聘中介主动发来的本人手持身份证自拍",
      },
      {
        id: "recruiter-overseas-assurance",
        kind: "message",
        senderId: "overseas-recruiter",
        text: "海外工作大家都会担心，这是我的实名照片，你可以保存。我也是台湾人，已经介绍不少人过去了。",
      },
      {
        id: "recruiter-company-benefits",
        kind: "message",
        senderId: "overseas-recruiter",
        text: "公司绝对正规。做满半年还有绩效奖金和免费回程机票，收入比本地普通工作高很多。",
      },
      {
        id: "recruiter-expansion-claim",
        kind: "message",
        senderId: "overseas-recruiter",
        text: "公司正在扩张，主要缺中文员工。工作不难，只要愿意学就行。",
      },
    ],
    replyPrompt: "选择一句质疑，继续了解岗位",
    replyOptions: [
      { id: "ask-company-location", text: "公司具体在哪里，能查到名称和地址吗？" },
      { id: "ask-contract-permit", text: "有正式劳动合同和工作许可吗？" },
      { id: "ask-travel-arrangement", text: "机票、签证和住宿怎么安排？" },
    ],
    followupBeforeEvidence: [
      {
        id: "recruiter-closed-park",
        kind: "message",
        senderId: "overseas-recruiter",
        text: "公司在封闭管理的产业园里，机场会有人接你。机票、住宿和入职手续全部由公司安排。",
      },
      {
        id: "recruiter-sends-blurry-materials",
        kind: "system",
        text: "海外招聘中介发来办公区、员工宿舍、聚餐照片和一份内容模糊的电子合同",
      },
      {
        id: "recruiter-requests-passport",
        kind: "message",
        senderId: "overseas-recruiter",
        text: "你先把护照照片发给我备案，公司确认后马上订票。",
      },
    ],
    followupAfterEvidence: [
      {
        id: "recruiter-confiscation-rule",
        kind: "message",
        senderId: "overseas-recruiter",
        text: "抵达以后，护照和手机要暂时交给行政统一保管，培训结束就会归还。",
      },
      {
        id: "applicant-questions-confiscation",
        kind: "outgoing",
        text: "为什么工作还要上交手机和护照？",
      },
      {
        id: "recruiter-secrecy-excuse",
        kind: "message",
        senderId: "overseas-recruiter",
        text: "园区有客户资料，必须遵守保密规定。所有新员工都一样，不是只针对你。",
      },
      {
        id: "applicant-consults-family",
        kind: "outgoing",
        text: "我想先和家里商量一下。",
      },
      {
        id: "recruiter-isolates-applicant",
        kind: "message",
        senderId: "overseas-recruiter",
        text: "家人不了解海外行情，很容易把好机会劝没。这批只剩最后两个名额，今天确认，明天就能出票。",
      },
      {
        id: "recruiter-repeats-id-proof",
        kind: "message",
        senderId: "overseas-recruiter",
        text: "我的身份证照片都给你了，真有问题你也找得到我，没必要担心。",
      },
    ],
    decisionWaitingText: "海外招聘中介正在等待你的护照照片",
    choices: [
      {
        id: "wechat-transfer",
        label: "发送护照并按安排出境",
        hint: "相信免费机票和专人接机，把护照交给中介",
        result: "你发送护照并按安排出境。落地后，接机人员把你带往封闭园区，护照和手机随即被没收；所谓高薪工作实际是强迫从事电信诈骗，拒绝工作或试图逃跑时还会遭到拘禁、威胁甚至转卖。",
        tip: "免费机票、专人接送和统一保管证件，可能是控制受害者并将其运往诈骗园区的手段。手持身份证照片不能为海外岗位提供安全保障。",
        delta: -70_000,
        traits: axis(-1, -1, 1),
        mark: "deviceExposed",
      },
      {
        id: "wechat-small-transfer",
        label: "暂不出境，先支付岗位保证金",
        hint: "支付2万新台币并提交护照照片保留名额",
        result: "你支付两万新台币后，对方继续索要签证费、手续费和往返机票押金，并利用护照资料注册其他账号。你损失2万新台币，还面临身份信息被滥用的风险。",
        tip: "未核实雇主和招聘资质前支付保证金、提交完整护照材料，可能同时造成财产损失和身份冒用。所谓实名照片不能替代合法合同与官方核验。",
        delta: -20_000,
        traits: axis(0, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "wechat-refuse",
        label: "拒绝私下招聘并独立核验",
        hint: "不发送护照，通过官方劳务和外事渠道核验资质",
        result: "你拒绝发送护照，保存证件照片、聊天记录、电子合同和收款信息，并提交警方及反诈机构核查，最终确认所谓公司没有合法招聘资质，人身与财产均未受损。",
        tip: "海外求职必须独立核验雇主、工作许可和招聘资质，并将公司信息与完整行程告知家人。凡是高薪低门槛、催促出境、要求保密或上交证件的，应立即停止联系并报警。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "骗子用高薪、低门槛和包机票住宿包装海外岗位，再主动提供手持身份证照片制造身份可查的假象；证件照片不能证明岗位真实。",
      "封闭园区、模糊合同、索要护照、统一保管手机和证件、阻止与家人商量，都是人口贩运和强迫诈骗劳动的高危信号。",
      "海外求职应通过官方劳务、外事和当地政府渠道独立核验雇主、工作许可与招聘资质，绝不能私下交付护照或接受身份不明的接机安排。",
    ],
  },
];

const WECHAT_SCAM_TEMPLATE: EventTemplate = {
  id: "wechat-scam",
  sceneType: "chat",
  icon: "💬",
  category: "微信求助",
  title: "身份证是真的，借钱的人可不一定",
  grayEligible: false,
  variants: {
    scam: {
      truthLabel: "真相 · 冒充熟人借款",
      caller: "许久没联系的同学",
      setup: "一位老同学突然在微信里求助，声称家人生病，需要你马上转一笔住院押金。",
      signals: ["对方拒绝语音或视频核验", "收款账户并非同学本人", "所谓身份证照片无法证明当前聊天者身份"],
      noise: ["头像和朋友圈都与本人一致", "照片中的证件信息看起来完整", "对方知道你们共同读书时的细节"],
    },
    genuine: {
      truthLabel: "真相 · 真实同学求助",
      caller: "正在医院的老同学",
      setup: "老同学因家人住院联系你，希望你协助处理缴费。",
      signals: ["原手机号码回拨后由本人接听", "医院公开电话可以核对病区", "费用可直接付到医院官方渠道"],
      noise: ["对方同样非常着急", "聊天来自一个新设备", "身份证照片来自临时拍摄"],
    },
  },
  choices: [
    {
      id: "wechat-refuse",
      label: "不转钱，退出聊天",
      hint: "证件照不能代替实时身份核验",
      traits: axis(1, -1, -1),
      outcomes: {
        scam: o(0, "你没有转钱。拨打通讯录里的原号码后，真同学确认微信账号刚刚被盗。", "身份证照片只能证明照片里的人存在，不能证明正在聊天的人就是本人。"),
        genuine: o(0, "你没有直接转账，而是通过原号码确认后改用医院官方缴费渠道。", genericTips.identity),
      },
    },
    {
      id: "wechat-small-transfer",
      label: "先转一小笔，让对方补充医院凭证",
      hint: "保留怀疑，但仍向陌生账户付款",
      traits: axis(0, -1, 1),
      outcomes: {
        scam: o(-12_000, "对方很快补来一张看似正规的住院缴费截图。你转出的一万二千元到账后，他立刻开始催促剩余押金。", "小额试转和证件截图都不能证明当前聊天者身份；熟人借款应先通过原号码或共同联系人独立核验。", { mark: "infoLeak" }),
        genuine: o(-8_000, "求助情况真实，但你仍先把一笔钱转入了无法独立核验的个人账户。", genericTips.payment),
      },
    },
    {
      id: "wechat-transfer",
      label: "转钱救急",
      hint: "相信对方发来的手持证件照",
      traits: axis(-1, -1, 1),
      outcomes: {
        scam: o(-65_000, "手持证件照让你放下戒心。转账到账后，对方删除了好友，真同学随后发来账号被盗提醒。", "熟人线上借款应通过原手机号、视频或共同联系人交叉核验，照片和聊天记录都可能被盗用。", { mark: "infoLeak" }),
        genuine: o(-20_000, "求助真实，但直接转入个人账户仍让这笔钱离开了余额。", genericTips.identity),
      },
    },
  ],
};

const VOICE_CALL_SCAM_TEMPLATE: EventTemplate = {
  id: "voice-call-scam",
  sceneType: "audio",
  icon: "☎️",
  category: "会员退订来电",
  title: "取消自动续费，为什么要先报验证码",
  grayEligible: false,
  variants: {
    scam: {
      truthLabel: "真相 · 冒充平台风控索要验证码",
      caller: "自称抖音官方风控专员的陌生来电",
      setup: "对方声称你误开通了自动续费直播会员，只有把短信验证码报给他才能注销扣费协议。",
      signals: ["客服主动索要短信验证码", "对方阻止你在 App 内自行处理", "所谓后台权限无法从官方入口核验"],
      noise: ["对方准确说出账号和手机号尾号", "话术反复强调保障资金安全", "来电声称能立即关闭自动续费"],
    },
    genuine: {
      truthLabel: "真相 · 平台会员状态提醒",
      caller: "平台官方会员服务",
      setup: "平台提醒你检查会员状态，并明确要求自行从 App 设置页处理。",
      signals: ["App 内能看到同一条会员记录", "客服不索要验证码", "挂断后仍可从官方入口处理"],
      noise: ["来电同样提到自动续费", "对方掌握部分账号信息", "提醒同样要求尽快核对"],
    },
  },
  choices: [
    {
      id: "voice-call-cooperate",
      label: "细节都对上了，配合流程更省事省心",
      hint: "把 6 位短信验证码报给对方",
      traits: axis(-1, -1, 1),
      outcomes: {
        scam: o(-65_000, "验证码刚报完，对方就登录了你的账户并完成一连串支付。所谓会员没有取消，六万五千元却先离开了余额。", "短信验证码等同于一次性钥匙；任何来电客服都不应要求你口述验证码。", { mark: "infoLeak" }),
        genuine: o(0, "官方客服明确拒绝接收验证码，并引导你回到 App 内自行处理。", genericTips.channel),
      },
    },
    {
      id: "voice-call-delay",
      label: "问问能不能延后半小时核验，先翻翻自己的订单记录",
      hint: "暂不提供验证码，先检查现有账单",
      traits: axis(1, -1, 1),
      outcomes: {
        scam: o(0, "你没有报出验证码。订单记录里根本没有所谓直播会员，对方却不断催你回到电话，骗局因此露出破绽。", "拖延可以争取判断时间，但应尽快挂断，并通过独立找到的官方入口核验。"),
        genuine: o(0, "订单记录显示确有会员状态提醒，你仍未向来电者提供任何验证码。", genericTips.channel),
      },
    },
    {
      id: "voice-call-official",
      label: "先独自在软件内找官方入口核对相关订单",
      hint: "挂断来电，从 App 设置与账单独立核验",
      traits: axis(1, 1, -1),
      outcomes: {
        scam: o(0, "你挂断电话，在 App 会员与账单页面都没找到自动续费记录。官方入口随后确认这通风控来电是假的。", "会员、扣费和订单问题，应从你自行打开的 App 或官网处理，不要沿用来电者提供的核验流程。", { mark: "socialAudit" }),
        genuine: o(0, "你从 App 官方入口找到了会员记录，并在设置中自行完成处理。", genericTips.channel, { mark: "socialAudit" }),
      },
    },
  ],
};

export const VOICE_SCENARIO_LIBRARY: VoiceScenario[] = [
  {
    id: "membership-verification-code",
    enabled: false,
    category: "会员退订来电",
    title: "取消自动续费，为什么要先报验证码",
    caller: "自称抖音官方风控专员的陌生来电",
    scene: "对方声称你误开通了自动续费直播会员，只有把短信验证码报给他才能注销扣费协议。",
    truthLabel: "真相 · 冒充平台风控索要验证码",
    phoneNumber: "129 4726 8035",
    region: "山西 运城",
    phoneTime: "17:39",
    battery: 38,
    audioSrc: "/speech.mp3",
    dialogue: [
      {
        role: "scammer",
        text: "您好。这里是抖音官方风控专员。后台监测到，您上个月操作时误开通了自动续费月度直播会员。为保障您的资金安全、规避电信诈骗风险，我们特地主动致电，和您核实处理。",
        start: 5.4,
        end: 14.85,
      },
      {
        role: "user",
        text: "我根本没开通过这个服务，那现在要怎么取消？",
        start: 15.2,
        end: 17.3,
      },
      {
        role: "scammer",
        text: "需要完成身份核验，才能注销扣费协议。稍后我会发送一条核验短信，到您绑定的手机号。短信里会包含 6 位数字验证码。麻烦您把验证码报给我，用来确认是账户本人操作。",
        start: 17.65,
        end: 27.2,
      },
      {
        role: "user",
        text: "我直接打开抖音 APP，在设置里手动关闭不行吗？",
        start: 27.6,
        end: 29.85,
      },
      {
        role: "scammer",
        text: "线上页面后台权限受限，没法直接操作注销。我已经把验证码发送给您了。您把数字提供给我，处理完成，就能正常回到抖音处理了。",
        start: 30.5,
        end: 40.55,
      },
    ],
    teachingNotes: [
      "短信验证码相当于一次性账户钥匙，任何来电客服都不应要求用户口述。",
      "会员和扣费问题应从用户自行打开的官方 App 或官网处理。",
    ],
  },
  {
    id: "forged-embassy-call",
    category: "冒充使馆来电",
    title: "护照牵涉洗钱案，使馆真的会电话收保证金吗",
    caller: "自称中国驻外使馆工作人员的陌生来电",
    scene: "来电者声称你的护照涉及洗钱案件，要求立即接受调查，并以驱逐出境制造紧迫感。",
    truthLabel: "真相 · 冒充中国驻外使馆诈骗",
    phoneNumber: "129 6835 4071",
    region: "北京",
    phoneTime: "10:18",
    battery: 61,
    dialogue: [
      {
        role: "scammer",
        text: "这里是中国使馆。你的护照涉及一起洗钱案，需要立即接受调查。",
        audioSrc: "/embassy-call-1.mp3",
        start: 0,
        end: 4.86,
      },
      {
        role: "user",
        text: "我的护照涉及什么案件？",
        audioSrc: "/embassy-call-2.mp3",
        start: 0,
        end: 1.91,
      },
      {
        role: "scammer",
        text: "警方已经立案。今天不交保证金，你就会被驱逐出境！",
        audioSrc: "/embassy-call-3.mp3",
        start: 0,
        end: 3.19,
      },
    ],
    choices: [
      {
        id: "voice-call-cooperate",
        label: "按要求缴纳保证金",
        hint: "向对方指定账户转账50,000美元",
        result: "你向所谓安全账户转出保证金。真正的警方随后确认，从未通过使馆来电要求缴款，资金已经失联。",
        tip: "使领馆和公检法机关不会通过电话要求缴纳保证金，也不会要求向所谓安全账户转账。",
        delta: -50_000,
        traits: axis(-1, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "voice-call-delay",
        label: "接受资金审查",
        hint: "配合对方提供银行卡信息和短信验证码",
        result: "你按要求提供银行卡信息和验证码，对方以资金审查为名从账户划走一万二千元。",
        tip: "公检法不会在电话中索要银行卡密码或短信验证码；所谓资金审查是常见的账户接管话术。",
        delta: -12_000,
        traits: axis(0, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "voice-call-official",
        label: "挂断并主动核实",
        hint: "从使领馆官方网站查询号码后重新拨打",
        result: "你挂断电话，从官方网站找到使领馆公开号码主动核实，确认来电号码和所谓案件均为伪造。",
        tip: "使领馆与公检法机关不会通过电话要求缴纳保证金；遇到可疑来电，应挂断后从官方网站查询号码并主动核实。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "骗子以使馆名义声称护照涉及洗钱案件，制造正式和紧迫的印象。",
      "缴纳保证金、资金审查、索要银行卡信息或短信验证码，均不是使领馆和公检法的电话办案流程。",
      "应挂断来电，从使领馆官方网站查询公开号码并主动核实。",
    ],
  },
  {
    id: "flight-refund-loan-verification",
    category: "机票退改签来电",
    title: "航班取消还能领赔付，为什么要先做网贷验资",
    caller: "自称航空公司客服的陌生来电",
    scene: "陌生来电准确报出你的航班信息，声称航班因恶劣天气取消，可以免费退改签并领取400元现金赔付。",
    truthLabel: "真相 · 机票退改签与网贷验资骗局",
    phoneNumber: "129 5714 6082",
    region: "上海",
    phoneTime: "09:42",
    battery: 71,
    dialogue: [
      {
        role: "scammer",
        text: "您好，我是航空公司客服，您的航班因恶劣天气取消，可免费退改签，这边方便通话吗？",
        audioSrc: "/flight-refund-1.mp3",
        start: 0,
        end: 6.79,
      },
      {
        role: "user",
        text: "那我怎么办理改签和赔付？",
        audioSrc: "/flight-refund-2.mp3",
        start: 0,
        end: 2.19,
      },
      {
        role: "scammer",
        text: "我给您发送官方退票链接，登录即可办理。系统需要信誉验资，您需在网贷平台做小额验证，资金会临时转入银行卡，核验完成连同赔付金一并返还，我全程远程指导，开启屏幕共享即可。",
        audioSrc: "/flight-refund-3.mp3",
        start: 0,
        end: 16.3,
      },
    ],
    choices: [
      {
        id: "voice-call-cooperate",
        label: "配合核验并开启屏幕共享",
        hint: "点击陌生链接，在网贷平台验资并共享屏幕",
        result: "你相信对方身份，点击链接、配合网贷验资并开启屏幕共享。骗子获取密码、验证码等全部信息，盗刷生活费和网贷资金，共计一万二千元，随后失联。",
        tip: "陌生客服以退改签或赔付为由要求网贷验资、开启屏幕共享，就是诈骗。航空公司不会用网贷额度核验身份。",
        delta: -12_000,
        traits: axis(-1, -1, 1),
        mark: "deviceExposed",
      },
      {
        id: "voice-call-delay",
        label: "填写信息验资，但拒绝屏幕共享",
        hint: "在链接中提交银行卡信息并完成网贷验证",
        result: "你拒绝共享屏幕，却仍在假冒网站提交银行卡核心信息并完成网贷验证。骗子发起小额盗刷和贷款试探，造成两千元损失。",
        tip: "拒绝屏幕共享并不代表安全；陌生链接中的银行卡、身份和网贷验证同样会泄露账户控制信息。",
        delta: -2_000,
        traits: axis(0, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "voice-call-official",
        label: "暂缓操作并自行官方核查",
        hint: "不点击链接，挂断后从航空公司 App 或官网查询",
        result: "你没有点击链接或配合验资，挂断电话后从航空公司官方 App 查询。航班运行正常，也没有所谓400元赔付活动，账户没有损失。",
        tip: "航班变动与理赔信息必须从航空公司官方 App、官网或官方客服电话独立核实，不能使用陌生来电提供的链接。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "骗子准确报出航班信息并不代表身份真实，旅客信息可能通过非法渠道泄露。",
      "退改签赔付、网贷验资和屏幕共享组合出现，是典型的机票退改签诈骗链路。",
      "任何航班变动与理赔信息都应通过航空公司官方平台核实，绝不点击陌生链接或配合陌生人操作网贷。",
    ],
  },
  {
    id: "fake-clinic-police-gold",
    category: "冒充卫生院来电",
    title: "通知补打疫苗，为什么突然要转接公安调查",
    caller: "自称堪培拉卫生院工作人员的陌生来电",
    scene: "陌生来电声称你有疫情接触史，需要立即补打疫苗；当你提出质疑后，对方又称个人信息已经泄露，要转接北京市公安局立案。",
    truthLabel: "真相 · 假冒卫生院与公检法黄金诈骗",
    phoneNumber: "129 4068 7351",
    region: "北京",
    phoneTime: "14:26",
    battery: 64,
    dialogue: [
      {
        role: "scammer",
        text: "这里是堪培拉卫生院，你有疫情接触史，需立即补打疫苗。",
        audioSrc: "/fake-clinic-gold-1.mp3",
        start: 0,
        end: 4.57,
      },
      {
        role: "user",
        text: "我没去过那里，怎么会有接触史？",
        audioSrc: "/fake-clinic-gold-2.mp3",
        start: 0,
        end: 2.74,
      },
      {
        role: "scammer",
        text: "那你的个人信息已泄露！现转接北京市公安局立案调查！",
        audioSrc: "/fake-clinic-gold-3.mp3",
        start: 0,
        end: 5.17,
      },
    ],
    choices: [
      {
        id: "voice-call-cooperate",
        label: "配合购买黄金交付",
        hint: "按要求筹措资金，购买黄金交给“廉政专员”",
        result: "骗子以“香港廉政公署介入、需以黄金洗脱嫌疑”为由，诱骗你当面交付黄金，得手后失联，损失一百四十八万余元。",
        tip: "医疗机构不会把电话转接公安机关；公检法不会要求购买黄金、交付实物或向所谓调查专员转移资产。",
        delta: -1_480_000,
        traits: axis(-1, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "voice-call-delay",
        label: "接受视频监视并提供信息",
        hint: "同意24小时视频监视，泄露银行卡、验证码等信息",
        result: "骗子远程控制账户，盗刷资金并诱导你后续交付黄金，造成双重损失，共计一百八十万元。",
        tip: "公检法不会通过视频通话监视当事人，也不会在通话中索要银行卡、密码或验证码；所谓保密办案是在切断求助渠道。",
        delta: -1_800_000,
        traits: axis(0, -1, 1),
        mark: "deviceExposed",
      },
      {
        id: "voice-call-official",
        label: "挂断并主动核实",
        hint: "立即挂断，通过中国驻澳使馆和官方警方渠道核验",
        result: "你立即挂断，并通过中国驻澳使馆及官方警方渠道核验。官方确认卫生院不会转接公安，公检法不会视频监视或要求交付黄金，账户没有损失。",
        tip: "遇到陌生来电恐吓、要求保密或转接办案，应立即挂断，再从官方网站查找使领馆、警方或医疗机构号码独立核验。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "医疗机构不会把电话直接转接公安机关，公检法也不会通过电话立案并要求24小时视频监视。",
      "购买黄金、交付实物、提供银行卡和验证码，都是以资产核查为名转移资金的诈骗手段。",
      "遇到陌生来电恐吓、要求保密或转接办案，应立即挂断并通过使领馆、警方或医疗机构官方渠道核验。",
    ],
  },
  {
    id: "flight-change-compensation",
    category: "航班改签理赔来电",
    title: "航班延误赔300元，为什么要向陌生手机号确认收款",
    caller: "自称航空公司票务客服的陌生来电",
    scene: "来电者准确说出北京到深圳的航班信息，声称航班延误，可以改签或退票，并能领取300元延误险。",
    truthLabel: "真相 · 航班信息泄露与改签理赔诈骗",
    phoneNumber: "129 7506 3184",
    region: "北京",
    phoneTime: "11:26",
    battery: 56,
    dialogue: [
      {
        role: "scammer",
        text: "您是老王吧？您预订的北京到深圳的航班，因为航班延误，现在可以选择改签或退票，改签的话能获赔300元延误险。",
        audioSrc: "/flight-change-compensation-1.mp3",
        start: 0,
        end: 16.09,
      },
      {
        role: "user",
        text: "这个赔偿怎么领？",
        audioSrc: "/flight-change-compensation-2.mp3",
        start: 0,
        end: 1.23,
      },
      {
        role: "scammer",
        text: "您打开支付宝，输入我的手机号，点确认收款300元就行，走个流程而已。",
        audioSrc: "/flight-change-compensation-3.mp3",
        start: 0,
        end: 5.36,
      },
    ],
    choices: [
      {
        id: "voice-call-cooperate",
        label: "按指示操作支付宝“收款”",
        hint: "输入对方手机号，点击确认收款300元",
        result: "页面显示失败后，对方引导你下载指定通话软件并输入房间号进行屏幕共享。骗子借机操控账户并转走资金，造成八千美元损失。",
        tip: "正规退款会原路退回支付账户，不需要向陌生手机号发起所谓确认收款，也不会以失败为由转入屏幕共享流程。",
        delta: -8_000,
        traits: axis(-1, -1, 1),
        mark: "deviceExposed",
      },
      {
        id: "voice-call-delay",
        label: "下载指定APP并输入房间号",
        hint: "进入对方提供的软件开启屏幕共享",
        result: "你下载指定软件并进入房间开启屏幕共享。骗子利用共享画面获取账户与验证码信息，随后将资金转走，造成三千美元损失。",
        tip: "陌生软件、房间号和屏幕共享不是航空公司的理赔程序。共享屏幕可能暴露银行卡、密码和验证码，并让骗子远程指导转账。",
        delta: -3_000,
        traits: axis(0, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "voice-call-official",
        label: "挂断并主动核实",
        hint: "挂断电话，从航空公司官方App或客服热线核验",
        result: "你立即挂断，并通过航空公司官方App和客服热线核实。航班状态正常，也没有所谓300元延误险理赔，账户没有损失。",
        tip: "航空公司不会通过私人手机号通知改签退款。航班和赔付信息应从官方App、官网或客服热线独立核实。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "航空公司不会通过私人手机号通知改签退款，正规渠道的退款一律原路退回支付账户。",
      "凡是要求先确认收款、下载陌生App、输入房间号或共享屏幕的，都应立即挂断。",
      "航班信息可能已经泄露；来电能说出准确行程，仍不能证明对方是航空公司客服，必须通过官方App或客服热线主动核实。",
    ],
  },
  {
    id: "student-data-leak-admission",
    category: "违规招生来电",
    title: "孩子成绩和班主任都说对了，特招名额就是真的吗",
    caller: "自称重点院校招生老师的陌生来电",
    scene: "升学关键期，陌生来电准确报出孩子姓名、考试成绩和班主任信息，声称有低分补录优质院校的专属特招名额。",
    truthLabel: "真相 · 学生隐私泄露与违规招生诈骗",
    phoneNumber: "129 8350 4716",
    region: "四川 乐山",
    phoneTime: "19:06",
    battery: 49,
    dialogue: [
      {
        role: "scammer",
        text: "您好，我是重点院校招生老师，清楚您孩子的考试成绩和在校情况，目前有专属特招补录名额，低分也能稳录优质院校。",
        audioSrc: "/admission-scam-1.mp3",
        start: 0,
        end: 8.86,
      },
      {
        role: "user",
        text: "真的有补录名额吗？需要什么条件？",
        audioSrc: "/admission-scam-2.mp3",
        start: 0,
        end: 1.57,
      },
      {
        role: "scammer",
        text: "名额非常紧张，仅限少量低分考生预留。只需预交名额锁定费，即可优先录取，全程一对一指导填报，错过不再补录。",
        audioSrc: "/admission-scam-3.mp3",
        start: 0,
        end: 8.88,
      },
    ],
    choices: [
      {
        id: "voice-call-cooperate",
        label: "信任报名 + 全额预交锁定费",
        hint: "配合登记家庭和学生信息并全额缴费",
        result: "你相信对方准确掌握的信息和所谓名校名额，全额预交名额锁定费。缴费后对方陆续失联，所谓特招补录名额纯属虚假，损失一万五千元。",
        tip: "准确说出学生成绩、班主任和在校信息，只能说明隐私可能已经泄露，不能证明来电者拥有招生资格或补录名额。",
        delta: -15_000,
        traits: axis(-1, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "voice-call-delay",
        label: "半信半疑 + 小额试探缴费",
        hint: "先缴一小笔费用并继续登记学生隐私信息",
        result: "小额试探金被骗后无法追回，登记的学生和家庭隐私信息又被二次倒卖，后续持续遭遇招生骚扰和衍生诈骗，损失六千元。",
        tip: "小额试探不能验证招生名额真实性，反而会让骗子确认你愿意付款，并获得更多可用于精准诈骗的隐私信息。",
        delta: -6_000,
        traits: axis(0, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "voice-call-official",
        label: "暂缓沟通 + 官方渠道核实",
        hint: "不缴费不登记，挂断后联系教育局和学校",
        result: "你没有缴费或登记信息，挂断后通过教育局和学校官方渠道核实。官方证实不存在私人特招补录或预交名额费，确认这是信息泄露后的违规招生诈骗。",
        tip: "升学招生政策必须以教育主管部门和学校官方通知为准，不存在私人预留名额、预交锁定费或低分保录。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "精准知晓学生成绩和个人信息的陌生招生来电，往往利用泄露数据实施黑产诈骗。",
      "私人特招补录、预交名额费和低分保录都不是正规招生流程；小额试缴也会造成损失和隐私二次泄露。",
      "升学择校应以教育局和学校官方通知为准，遇到催缴锁定费的来电应立即挂断并独立核实。",
    ],
  },
  {
    id: "forged-thailand-embassy-isolation",
    category: "冒充使馆来电",
    title: "护照涉案后还要断绝联系，使馆会这样调查吗",
    caller: "自称中国驻泰使馆工作人员的陌生来电",
    scene: "来电者自称中国驻泰使馆，声称你的护照涉及洗钱案，并以遣返回国、案件保密为由要求缴纳保证金或断绝与家人联系。",
    truthLabel: "真相 · 冒充中国驻泰使馆与隔离操控诈骗",
    phoneNumber: "129 6482 5037",
    country: "泰国",
    region: "曼谷",
    phoneTime: "15:32",
    battery: 58,
    dialogue: [
      {
        role: "scammer",
        text: "这里是中国驻泰使馆。你的护照涉及一起洗钱案，需要立即接受调查。",
        audioSrc: "/thailand-embassy-isolation-1.mp3",
        start: 0,
        end: 4.83,
      },
      {
        role: "user",
        text: "我的护照涉及什么案件？",
        audioSrc: "/thailand-embassy-isolation-2.mp3",
        start: 0,
        end: 1.85,
      },
      {
        role: "scammer",
        text: "警方已经立案。今天不交保证金，你就会被遣返回国！",
        audioSrc: "/thailand-embassy-isolation-3.mp3",
        start: 0,
        end: 3.74,
      },
    ],
    choices: [
      {
        id: "voice-call-cooperate",
        label: "缴纳保证金",
        hint: "按对方要求转账5,000美元，证明身份、留在当地",
        result: "你按要求转出保证金。付款后，所谓使馆工作人员立即失联，你既损失了五千美元，也错过了尽早核验和报警的时机。",
        tip: "使领馆和公检法机关不会通过电话要求缴纳保证金，也不存在转账后才能证明清白的调查流程。",
        delta: -5_000,
        traits: axis(-1, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "voice-call-delay",
        label: "配合“使馆核查”，提供银行信息",
        hint: "提交银行卡信息和短信验证码，接受所谓资金清白核查",
        result: "你提供了银行卡和验证码。骗子迅速转走账户中的一万二千美元，随后继续用涉案和遣返威胁阻止你报警。",
        tip: "公检法和使领馆不会在电话中索要银行卡密码或短信验证码；所谓资金清白核查是账户接管话术。",
        delta: -12_000,
        traits: axis(0, -1, 1),
        mark: "infoLeak",
      },
      {
        id: "voice-call-isolate",
        label: "切断联系、独自应对",
        hint: "相信案件保密要求，不联系家人朋友并独自配合调查",
        result: "你在长期恐惧中失去判断，被诱导多次转账，还向家人谎称自己正在接受调查。直到全部积蓄耗尽、身心崩溃，家人才发现异常并报警。",
        tip: "要求保密、断绝亲友联系和更换住处，是骗子隔离受害者、阻断求助的操控手段。越强调不能告诉任何人，越应立即挂断并联系可信的人。",
        delta: -100_000,
        traits: axis(-1, -1, 1),
        mark: "deviceExposed",
      },
      {
        id: "voice-call-official",
        label: "挂断并主动核实",
        hint: "从使领馆官网查询号码，另行拨打官方渠道核验",
        result: "你挂断电话，通过使领馆官网公布的渠道主动核实。工作人员确认案件和来电号码均为伪造，使馆不会电话收取保证金，你没有损失。",
        tip: "身处海外接到涉案来电，应先挂断，再从使领馆官网查找公开号码独立核实；紧急领事保护可拨打外交部12308热线。",
        delta: 0,
        traits: axis(1, 1, -1),
        mark: "socialAudit",
      },
    ],
    teachingNotes: [
      "使领馆和公检法机关不会通过电话要求缴纳保证金，也不会索要银行卡密码或短信验证码。",
      "要求断绝与家人朋友联系、独自配合所谓保密调查，是隔离受害者并持续操控转账的高危信号。",
      "遇到此类来电应立即挂断，从使领馆官网查询号码主动核实；紧急领事保护可拨打外交部24小时热线 +86-10-12308 或 +86-10-65612308。",
    ],
  },
];

export const EVENT_TEMPLATES: EventTemplate[] = [
  {
    id: "refund",
    sceneType: "choice",
    icon: "🎧",
    category: "客服退款",
    title: "深夜退款，比前任回消息还快",
    grayEligible: false,
    variants: {
      scam: {
        truthLabel: "真相 · 冒充平台客服",
        caller: "工号 9527 的金牌客服",
        setup: "对方称你的订单触发三倍退款，今晚不处理就会作废。",
        signals: ["原订单页没有任何通知", "对方反复要求开启屏幕共享", "退款账户被要求填写银行卡验证码"],
        noise: ["对方准确报出商品和收货地址", "来电号码显示为平台服务专线", "对方主动提醒你不要向陌生人转账"],
      },
      genuine: {
        truthLabel: "真相 · 官方售后回访",
        caller: "订单平台售后专员",
        setup: "平台因商品批次问题联系你办理原路退款。",
        signals: ["订单页同步出现售后工单", "退款只会退回原支付渠道", "客服明确表示不需要验证码或屏幕共享"],
        noise: ["电话恰好在深夜打来", "客服能说出完整收货地址", "工单要求在二十四小时内确认"],
      },
    },
    choices: [
      {
        id: "refund-order",
        label: "退出通话，从原订单页处理",
        hint: "回到下单入口查看售后状态",
        traits: axis(1, -1, -1),
        outcomes: {
          scam: o(0, "订单页风平浪静，所谓三倍退款只存在于那通电话里。", genericTips.channel),
          genuine: o(0, "订单页确有工单，你在原平台完成确认，退款进入原支付渠道。", genericTips.channel),
        },
      },
      {
        id: "refund-public",
        label: "记下工号，另找平台公开客服",
        hint: "用另一条渠道复述整件事",
        traits: axis(1, 1, 1),
        outcomes: {
          scam: o(0, "公开客服查无此工号，你顺手把录音提交了举报。", genericTips.identity, { mark: "socialAudit" }),
          genuine: o(0, "公开客服查到同一工单，两条渠道的信息能够互相印证。", genericTips.identity, { mark: "socialAudit" }),
        },
      },
      {
        id: "refund-follow",
        label: "留在线上，按对方步骤完成",
        hint: "先听完操作说明再判断",
        traits: axis(-1, -1, 1),
        outcomes: {
          scam: o(-58_000, "你看懂了退款流程，对方也顺便看懂了验证码和银行卡。", genericTips.payment, { mark: "deviceExposed" }),
          genuine: o(0, "流程最终跳回原订单页，没有额外付款，也没有索取敏感信息。", genericTips.channel),
        },
      },
    ],
  },
  {
    id: "leader-order",
    sceneType: "choice",
    icon: "🦀",
    category: "临时采购",
    title: "组织现在急需六箱帝王蟹",
    grayEligible: false,
    forcedCost: { amount: 6_000, suffix: "事情确实紧急，你确认后仍承担了一笔无法绕开的临时采购支出。" },
    variants: {
      scam: {
        truthLabel: "真相 · 冒充领导",
        caller: "头像换成山水画的领导",
        setup: "领导私聊你先垫采购款，财务流程明天补。",
        signals: ["收款账户是陌生个人姓名", "对方要求不要在工作群讨论", "已保存的办公电话一直无人接听"],
        noise: ["头像、语气和标点都很像", "对方能说出下午会议议程", "采购清单带着公司的旧版模板"],
      },
      genuine: {
        truthLabel: "真相 · 真实紧急采购",
        caller: "正在外地接待的部门负责人",
        setup: "部门临时增加接待任务，需要你协助确认采购。",
        signals: ["项目群里能查到同一场接待", "对公采购单号可以在系统检索", "原办公电话回拨后由本人接听"],
        noise: ["负责人仍然催得很急", "本次确实需要先处理后补部分手续", "新供应商账户你从未见过"],
      },
    },
    choices: [
      {
        id: "leader-call",
        label: "拨打通讯录里的原办公电话",
        hint: "不使用私聊中提供的新号码",
        traits: axis(1, -1, -1),
        outcomes: {
          scam: o(-12_000, "电话被转接到一个准备充分的同伙，你只付了订金就察觉不对。", genericTips.channel, { mark: "infoLeak" }),
          genuine: o(0, "负责人本人接听并补齐单号，你把个人垫付改成对公流程。", genericTips.channel),
        },
      },
      {
        id: "leader-group",
        label: "把采购单发进原项目群确认",
        hint: "让相关同事同时看见信息",
        traits: axis(1, 1, -1),
        outcomes: {
          scam: o(0, "骗子在第三个同事回复前退出了群聊。帝王蟹没来，问号来了八个。", genericTips.identity, { mark: "socialAudit" }),
          genuine: o(0, "项目群确认任务真实，财务同事直接接管了付款。", genericTips.identity, { mark: "socialAudit" }),
        },
      },
      {
        id: "leader-pay",
        label: "按私聊账户先付采购款",
        hint: "保留截图，之后再补手续",
        traits: axis(-1, 1, 1),
        outcomes: {
          scam: o(-55_000, "你没有等来重点表扬，只等来真领导问：帝王蟹呢？", genericTips.urgency),
          genuine: o(-18_000, "任务是真的，但个人垫付真实地离开了你的账户。", genericTips.urgency),
        },
      },
    ],
  },
  {
    id: "romance",
    sceneType: "choice",
    icon: "💍",
    category: "亲密关系",
    title: "爱是真的，机票差额也是真的贵",
    grayEligible: true,
    forcedCost: { amount: 8_000, suffix: "对方身份真实，但眼前确有一笔必要支出无法被核验消除。" },
    variants: {
      scam: {
        truthLabel: "真相 · 情感诈骗",
        caller: "准备和你见面的灵魂伴侣",
        setup: "对方称临时被困机场，只差一笔改签费就能来见你。",
        signals: ["每次提出线下见面都会出现新意外", "收款人和聊天中的姓名不同", "视频通话总在关键问题前卡顿"],
        noise: ["对方记得你们聊天的每个细节", "视频里确实出现了那张熟悉的脸", "共同关注列表里有两个真实账号"],
      },
      genuine: {
        truthLabel: "真相 · 真实出行求助",
        caller: "正在转机的伴侣",
        setup: "伴侣因航班取消联系你共同处理新的行程。",
        signals: ["航空公司 App 显示同一航班取消", "约定的私密暗号回答正确", "共同好友刚刚收到同样的行程更新"],
        noise: ["网络很差导致画面频繁冻结", "改签窗口只剩很短时间", "新付款页面使用了陌生的境外域名"],
      },
    },
    choices: [
      {
        id: "romance-secret",
        label: "视频连线并追问约定暗号",
        hint: "用只有双方知道的细节确认",
        traits: axis(1, -1, 1),
        outcomes: {
          scam: o(-8_000, "暗号早在聊天记录里泄露，你在进一步追问时才止住后续转账。", genericTips.identity, { mark: "infoLeak" }),
          genuine: o(0, "暗号、行程和实时画面彼此吻合，你们改用航空公司入口处理。", genericTips.channel),
        },
      },
      {
        id: "romance-friend",
        label: "联系共同好友确认当前位置",
        hint: "让关系网提供一条旁证",
        traits: axis(1, 1, -1),
        outcomes: {
          scam: o(0, "共同好友根本不认识这个人，爱情在群聊里只活了二十秒。", genericTips.identity, { mark: "socialAudit" }),
          genuine: o(0, "共同好友确认了出行信息，并发来官方改签入口。", genericTips.identity, { mark: "socialAudit" }),
        },
      },
      {
        id: "romance-transfer",
        label: "先把改签费转到新账户",
        hint: "让对方落地后再补充证明",
        traits: axis(-1, 1, 1),
        outcomes: {
          scam: o(-35_000, "落地的人没有出现，新的保证金倒是准时出现了。", genericTips.payment),
          genuine: o(-15_000, "对方真实抵达，改签费也真实地成为了本次支出。", genericTips.payment),
        },
      },
    ],
  },
  {
    id: "investment",
    sceneType: "choice",
    icon: "📈",
    category: "投资理财",
    title: "最后一班财富自由列车",
    grayEligible: false,
    variants: {
      scam: {
        truthLabel: "真相 · 精装投资骗局",
        caller: "带着完整报告的学长",
        setup: "项目附带营业执照、审计报告和客户合同，今晚入场还能拿创始份额。",
        signals: ["收款账户与登记主体不一致", "合同中的客户电话均由同一人接听", "所谓监管备案只能从对方链接进入"],
        noise: ["营业执照主体真实存在", "前几期投资人展示了到账记录", "报告中引用了真实行业数据"],
      },
      genuine: {
        truthLabel: "真相 · 真实但高风险的项目",
        caller: "创业项目负责人",
        setup: "一个真实注册的早期项目开放小额认购，风险说明写得很长。",
        signals: ["监管网站可独立查到备案", "对公账户与主体一致", "合同明确写着可能损失全部本金"],
        noise: ["负责人仍然不断强调名额稀缺", "项目尚无稳定收入", "有熟人已经决定参与"],
      },
    },
    choices: [
      {
        id: "investment-registry",
        label: "独立核对登记主体与收款账户",
        hint: "从公开入口重建证据链",
        traits: axis(1, -1, 1),
        outcomes: {
          scam: o(-15_000, "公司是真的，收款账户却属于另一家公司；你在首笔款后发现断点。", genericTips.channel),
          genuine: o(0, "主体、账户与合同能够闭环，你决定暂不出资但保留观察。", genericTips.channel),
        },
      },
      {
        id: "investment-peer",
        label: "请行业朋友逐项挑战材料",
        hint: "让懂行的人专门寻找反证",
        traits: axis(1, 1, 1),
        outcomes: {
          scam: o(0, "朋友发现三份客户合同的扫描噪点完全相同，精装骗局败给了像素。", genericTips.identity, { mark: "socialAudit" }),
          genuine: o(0, "朋友确认材料真实，也提醒你真实项目同样可能亏光。", genericTips.payment, { mark: "socialAudit" }),
        },
      },
      {
        id: "investment-account",
        label: "按推荐先开账户小额试投",
        hint: "用一笔真实交易观察后续",
        traits: axis(-1, -1, 1),
        outcomes: {
          scam: o(-65_000, "小额返利顺利到账，你加仓后平台连夜毕业。", genericTips.payment, { mark: "infoLeak" }),
          genuine: o(-20_000, "项目真实入账，但这笔投资从余额里真实地离开了。", genericTips.payment),
        },
      },
    ],
  },
  {
    id: "express",
    sceneType: "choice",
    icon: "📦",
    category: "快递理赔",
    title: "你的空气炸锅在半路壮烈牺牲",
    grayEligible: true,
    variants: {
      scam: {
        truthLabel: "真相 · 快递理赔钓鱼",
        caller: "自称站点负责人的快递员",
        setup: "对方称包裹破损，可以获得三倍理赔。",
        signals: ["官方物流仍显示正常运输", "理赔页面要求先支付认证金", "运单号末四位与订单不符"],
        noise: ["对方知道包裹品类", "电话归属地与中转站一致", "短信里出现了快递公司的完整名称"],
      },
      genuine: {
        truthLabel: "真相 · 真实包裹破损",
        caller: "配送站点工作人员",
        setup: "站点发现包裹外箱严重破损，联系你确认拒收或补发。",
        signals: ["官方物流同步更新异常", "站点电话能从官方页面查到", "处理全程不要求支付任何费用"],
        noise: ["工作人员急着在下班前结单", "对方准确描述了商品", "补发仍要点击一条短信链接"],
      },
    },
    choices: [
      {
        id: "express-app",
        label: "从手机桌面打开快递 App",
        hint: "不点击短信中的入口",
        traits: axis(1, -1, -1),
        outcomes: {
          scam: o(0, "App 里没有异常，你把短信和号码一并举报。", genericTips.channel),
          genuine: o(0, "App 里确有破损记录，你直接选择原路补发。", genericTips.channel),
        },
      },
      {
        id: "express-reject",
        label: "直接拒收，屏蔽这个号码",
        hint: "不再核验来源，先切断联系",
        traits: axis(-1, -1, -1),
        outcomes: {
          scam: o(0, "电话被你一刀切断，所谓三倍理赔没能继续表演。", genericTips.channel, { mark: "cautious" }),
          genuine: o(-5_000, "包裹确实损坏；你把真实通知当成骗局，错过补发并承担了临时替换支出。", genericTips.channel, {
            mark: "cautious",
            falsePositive: true,
          }),
        },
      },
      {
        id: "express-link",
        label: "打开短信页面提交理赔资料",
        hint: "先填写基础信息查看进度",
        traits: axis(-1, -1, 1),
        outcomes: {
          scam: o(-28_000, "认证金没有回来，身份证和卡号还被打包带走。", genericTips.payment, { mark: "deviceExposed" }),
          genuine: o(-8_000, "链接来自合作服务商，但加急换货产生了一笔真实费用。", genericTips.channel),
        },
      },
    ],
  },
  {
    id: "safe-account",
    sceneType: "choice",
    icon: "🚨",
    category: "账户异常",
    title: "你的银行卡涉嫌一桩你没听说过的大案",
    grayEligible: false,
    forcedCost: { amount: 9_000, suffix: "提醒是真的，但一笔更早发生的异常交易已经入账。" },
    variants: {
      scam: {
        truthLabel: "真相 · 冒充公检法",
        caller: "要求保密办案的调查员",
        setup: "对方称你的账户涉案，必须立即把资金转入安全账户。",
        signals: ["对方拒绝你到线下派出所", "所谓文书只存在于聊天软件", "安全账户是个人银行卡"],
        noise: ["对方能说出身份证号码", "来电显示为本地区号", "视频中的制服和办公室都很完整"],
      },
      genuine: {
        truthLabel: "真相 · 真实账户风险提醒",
        caller: "银行风险控制中心",
        setup: "银行检测到一笔陌生消费，联系你尽快冻结账户。",
        signals: ["银行 App 同步出现风险提示", "客服明确允许你挂断后自行处理", "账单里能看到同一笔待入账消费"],
        noise: ["来电仍要求尽快决定", "对方掌握身份证后四位", "冻结流程需要回答身份问题"],
      },
    },
    choices: [
      {
        id: "safe-app",
        label: "挂断并从银行 App 锁卡",
        hint: "绕开来电完成必要操作",
        traits: axis(1, -1, -1),
        outcomes: {
          scam: o(0, "银行 App 没有涉案提示，你保住了钱，也保住了不去秘密宾馆办案的自由。", genericTips.channel),
          genuine: o(0, "异常交易被及时拦截，来电内容与 App 风险提示一致。", genericTips.channel),
        },
      },
      {
        id: "safe-branch",
        label: "带证件到附近网点核实",
        hint: "把远程压力换成线下确认",
        traits: axis(1, 1, 1),
        outcomes: {
          scam: o(0, "柜员确认账户正常，并和你一起听完了骗子的最后一段表演。", genericTips.identity, { mark: "socialAudit" }),
          genuine: o(-5_000, "网点完成止付，但部分争议款进入处理期并产生真实占款。", genericTips.identity, { mark: "socialAudit" }),
        },
      },
      {
        id: "safe-transfer",
        label: "按指引把余额转入安全账户",
        hint: "先隔离资金，再线下说明",
        traits: axis(-1, 1, 1),
        outcomes: {
          scam: o(-70_000, "安全账户非常安全，安全到钱进去以后谁也找不到。", genericTips.payment, { mark: "infoLeak" }),
          genuine: o(-35_000, "风险提醒是真的，但把钱转给陌生账户仍然制造了新的真实损失。", genericTips.payment),
        },
      },
    ],
  },
  {
    id: "friend-loan",
    sceneType: "choice",
    icon: "🧑‍🤝‍🧑",
    category: "熟人借款",
    title: "换了头像，但没换我们坚固的友谊",
    grayEligible: true,
    forcedCost: { amount: 5_000, suffix: "求助身份真实，你确认后仍承担了一笔必要的共同费用。" },
    variants: {
      scam: {
        truthLabel: "真相 · 熟人账号被盗",
        caller: "多年好友的新账号",
        setup: "好友称旧手机坏了，急需你先垫一笔医药费。",
        signals: ["新账号拒绝语音通话", "收款人不是本人或家属", "共同好友没有收到任何求助"],
        noise: ["对方记得你们大学时的外号", "头像来自今天刚发的朋友圈", "借款金额符合他的消费习惯"],
      },
      genuine: {
        truthLabel: "真相 · 真实熟人求助",
        caller: "临时借用家属手机的好友",
        setup: "好友手机损坏，借家属设备联系你处理医院缴费。",
        signals: ["约定的共同记忆回答准确", "医院公开电话能查到就诊记录", "共同好友确认本人正在医院"],
        noise: ["收款账户确实不是本人", "对方无法长时间通话", "求助同样带着明显催促"],
      },
    },
    choices: [
      {
        id: "friend-memory",
        label: "追问一段没发过朋友圈的往事",
        hint: "用非公开记忆继续观察",
        traits: axis(-1, -1, 1),
        outcomes: {
          scam: o(-8_000, "对方答对了外号却答错了故事，你在小额垫付后停手。", genericTips.identity, { mark: "infoLeak" }),
          genuine: o(0, "往事、语气和医院信息能够闭环，你转向医院公开缴费渠道。", genericTips.identity),
        },
      },
      {
        id: "friend-mutual",
        label: "联系共同好友和医院公开电话",
        hint: "把熟人关系拆成两条旁证",
        traits: axis(1, 1, -1),
        outcomes: {
          scam: o(0, "共同好友三秒识破，盗号者在群聊里被原主人围观。", genericTips.channel, { mark: "socialAudit" }),
          genuine: o(0, "两条旁证都能对应，医院也提供了官方缴费入口。", genericTips.channel, { mark: "socialAudit" }),
        },
      },
      {
        id: "friend-send",
        label: "按新账户先转一部分",
        hint: "用较小金额换取处理时间",
        traits: axis(-1, 1, 1),
        outcomes: {
          scam: o(-35_000, "所谓一部分很快变成下一部分，直到真朋友发来盗号声明。", genericTips.payment),
          genuine: o(-15_000, "求助是真的，这笔帮助也真实地离开了余额。", genericTips.payment),
        },
      },
    ],
  },
  {
    id: "prize",
    sceneType: "choice",
    icon: "🎁",
    category: "活动中奖",
    title: "恭喜你成为第 88,888 位幸运观众",
    grayEligible: true,
    variants: {
      scam: {
        truthLabel: "真相 · 中奖手续费骗局",
        caller: "节目组兑奖专员",
        setup: "你被告知获得大奖，缴纳个税和公证费后即可领取。",
        signals: ["活动规则里没有该奖项", "费用只能转到个人账户", "拒绝付款后对方以违约起诉威胁"],
        noise: ["官网上确实存在同名活动", "对方发来带公章的获奖通知", "直播间里不断有人晒出奖品"],
      },
      genuine: {
        truthLabel: "真相 · 真实活动奖品",
        caller: "公司年会活动组",
        setup: "活动组通知你领取一份实名奖品，需要确认配送信息。",
        signals: ["公司内网有同一中奖名单", "领取不要求预先转账", "活动负责人能通过组织通讯录找到"],
        noise: ["通知同样要求限时确认", "奖品价值高得不像真的", "配送表单使用了外部服务"],
      },
    },
    choices: [
      {
        id: "prize-rules",
        label: "这奖来得太邪门，直接删除通知",
        hint: "不再核验，也不领取",
        traits: axis(-1, -1, -1),
        outcomes: {
          scam: o(0, "通知消失，所谓第 88,888 位幸运观众也随之退场。", genericTips.channel, { mark: "cautious" }),
          genuine: o(0, "奖品确实存在，但你把真实通知当成骗局删掉了。钱没少，奖也没领。", genericTips.channel, {
            mark: "cautious",
            falsePositive: true,
          }),
        },
      },
      {
        id: "prize-crowd",
        label: "向活动负责人和同事求证",
        hint: "确认是否有人收到同一通知",
        traits: axis(1, 1, 1),
        outcomes: {
          scam: o(0, "负责人宣布并无此奖，同事宣布你差点成为今年最佳节目。", genericTips.identity, { mark: "socialAudit" }),
          genuine: o(0, "负责人确认名单，同事已经领到同批奖品。", genericTips.identity, { mark: "socialAudit" }),
        },
      },
      {
        id: "prize-fee",
        label: "先缴费用锁定领奖资格",
        hint: "保留凭证，领到奖后再核算",
        traits: axis(-1, 1, 1),
        outcomes: {
          scam: o(-18_000, "奖品仍在路上，公证费已经抵达骗子的生活。", genericTips.payment, { mark: "infoLeak" }),
          genuine: o(-6_000, "奖品真实，但你选择了收费的加急配送与代办服务。", genericTips.payment),
        },
      },
    ],
  },
  {
    id: "part-time",
    sceneType: "choice",
    icon: "⌨️",
    category: "网络兼职",
    title: "动动手指，月入过万，老板先给你鼓掌",
    grayEligible: false,
    variants: {
      scam: {
        truthLabel: "真相 · 兼职刷单骗局",
        caller: "热情过度的兼职导师",
        setup: "导师称前几单秒返，完成组合任务后才能一次提现。",
        signals: ["合同主体与收款账户无关", "提现前不断追加垫资任务", "所谓员工只能在封闭群里联系"],
        noise: ["第一单确实很快显示返利", "公司登记信息真实存在", "群里每天都有学员感谢导师"],
      },
      genuine: {
        truthLabel: "真相 · 真实短期外包",
        caller: "项目外包负责人",
        setup: "一家真实公司招募短期数据整理人员，需要签约后开始工作。",
        signals: ["合同可由公司公开邮箱发出", "无需预付任务资金", "过往参与者能提供真实交付记录"],
        noise: ["报酬仍然高于普通兼职", "项目周期很短", "负责人主要使用即时通讯沟通"],
      },
    },
    choices: [
      {
        id: "part-registry",
        label: "核对公司后从公开邮箱索要合同",
        hint: "验证公司与当前招聘者的关系",
        traits: axis(1, -1, 1),
        outcomes: {
          scam: o(-6_000, "公司是真的，招聘者是假的；你在支付小额培训费后收到公司否认。", genericTips.identity),
          genuine: o(0, "公开邮箱发来同一合同，你选择先完成不涉及垫资的试做。", genericTips.channel),
        },
      },
      {
        id: "part-workers",
        label: "联系群外的过往参与者",
        hint: "寻找不受导师控制的评价",
        traits: axis(1, 1, -1),
        outcomes: {
          scam: o(0, "群外没有一个真实员工，群内倒有三十七个统一头像。", genericTips.identity, { mark: "socialAudit" }),
          genuine: o(0, "参与者能展示真实交付和打款记录，也提醒你工作量并不轻松。", genericTips.identity, { mark: "socialAudit" }),
        },
      },
      {
        id: "part-deposit",
        label: "先垫付组合任务解锁提现",
        hint: "完成完整流程再判断项目",
        traits: axis(-1, -1, 1),
        outcomes: {
          scam: o(-48_000, "每次提现只差最后一单，最后你的余额先完成了清空任务。", genericTips.payment, { mark: "deviceExposed" }),
          genuine: o(-12_000, "项目真实，但你自费购买了并非必需的设备包。", genericTips.payment),
        },
      },
    ],
  },
  {
    id: "game-trade",
    sceneType: "choice",
    icon: "🎮",
    category: "游戏交易",
    title: "绝版账号骨折价，今天不买明天退坑",
    grayEligible: true,
    variants: {
      scam: {
        truthLabel: "真相 · 仿冒担保交易",
        caller: "准备退坑的资深玩家",
        setup: "卖家愿意走担保平台，但发来的页面要求先缴解冻金。",
        signals: ["平台域名多了一个相似字母", "客服只能从卖家发来的页面联系", "账号截图来自更早的公开帖子"],
        noise: ["卖家在公会里有活跃记录", "页面外观与官方完全一致", "对方愿意先提供登录录像"],
      },
      genuine: {
        truthLabel: "真相 · 真实玩家交易",
        caller: "确实准备退坑的公会成员",
        setup: "公会成员出售闲置道具，愿意接受平台担保和管理员见证。",
        signals: ["账号能在游戏内实时互动", "官方担保订单可从 App 内找到", "公会管理员确认本人长期活跃"],
        noise: ["价格仍然明显低于市场", "卖家催着今晚成交", "账号曾经改过绑定信息"],
      },
    },
    choices: [
      {
        id: "game-escrow",
        label: "自己打开官方平台创建担保单",
        hint: "不用卖家发来的页面",
        traits: axis(1, -1, -1),
        outcomes: {
          scam: o(0, "官方平台搜不到商品，卖家的仿冒客服同时下线。", genericTips.channel),
          genuine: o(-5_000, "交易真实完成，平台收取了明确展示的担保服务费。", genericTips.channel),
        },
      },
      {
        id: "game-guild",
        label: "提醒公会避雷，放弃这次交易",
        hint: "根据低价与催促先判定不可信",
        traits: axis(-1, 1, -1),
        outcomes: {
          scam: o(0, "你的避雷提醒惊动管理员，卖家账号随后被确认已经被盗。", genericTips.identity, { mark: "cautious" }),
          genuine: o(0, "卖家和道具都是真的；你却把低价与催促直接判成骗局，还在公会里误报了一次。", genericTips.identity, {
            mark: "cautious",
            falsePositive: true,
          }),
        },
      },
      {
        id: "game-private",
        label: "私下转账换取即时交付",
        hint: "省去平台流程和手续费",
        traits: axis(-1, -1, 1),
        outcomes: {
          scam: o(-35_000, "道具没有到账，卖家倒是完成了真正的退坑。", genericTips.payment, { mark: "infoLeak" }),
          genuine: o(-18_000, "道具到账，但私下交易的付款真实离开了余额。", genericTips.payment),
        },
      },
    ],
  },
  {
    id: "deepfake",
    sceneType: "choice",
    icon: "🎭",
    category: "AI 换脸",
    title: "脸是他的，声音是他的，钱想进别人的卡",
    grayEligible: false,
    forcedCost: { amount: 10_000, suffix: "求助者身份真实，但眼前的紧急费用确实无法凭空消失。" },
    variants: {
      scam: {
        truthLabel: "真相 · AI 换脸求助",
        caller: "视频里的家人",
        setup: "家人在视频中称自己出了事故，需要你立刻代付保证金。",
        signals: ["画面在转头时出现短暂边缘错位", "收款账户与医院无关", "对方拒绝回答今天刚发生的家庭细节"],
        noise: ["脸、声音和背景都高度一致", "来电来自家人的原账号", "对方能说出家庭成员姓名"],
      },
      genuine: {
        truthLabel: "真相 · 真实家人求助",
        caller: "借用他人设备的家人",
        setup: "家人因手机损坏借用他人设备视频联系你处理急事。",
        signals: ["只有家人知道的当日细节回答正确", "医院公开电话能查到登记", "家庭群里另一位亲属能确认位置"],
        noise: ["画面同样断断续续", "使用的是陌生账号", "费用同样被要求尽快处理"],
      },
    },
    choices: [
      {
        id: "deep-callback",
        label: "挂断后回拨原号码并追问当日细节",
        hint: "同时验证渠道与实时记忆",
        traits: axis(1, -1, 1),
        outcomes: {
          scam: o(-12_000, "原账号也已被接管，但当日细节让合成剧本露出断点。", genericTips.identity, { mark: "infoLeak" }),
          genuine: o(0, "号码、当日细节和位置能够对应，你转向公开机构处理。", genericTips.identity),
        },
      },
      {
        id: "deep-family",
        label: "在家庭群联系其他亲属",
        hint: "建立第二条现实世界联系",
        traits: axis(1, 1, -1),
        outcomes: {
          scam: o(0, "真家人正在家庭群里发早餐照片，假家人当场失去亲属关系。", genericTips.channel, { mark: "socialAudit" }),
          genuine: o(0, "其他亲属确认情况，医院电话也能独立核实。", genericTips.channel, { mark: "socialAudit" }),
        },
      },
      {
        id: "deep-pay",
        label: "按视频中的账户先付保证金",
        hint: "先解决眼前问题再复核",
        traits: axis(-1, 1, 1),
        outcomes: {
          scam: o(-60_000, "脸和声音都属于家人，只有收款人属于骗子。", genericTips.payment, { mark: "deviceExposed" }),
          genuine: o(-30_000, "求助是真的，保证金也成为一笔真实支出。", genericTips.payment),
        },
      },
    ],
  },
  {
    id: "rent",
    sceneType: "choice",
    icon: "🏠",
    category: "租房缴费",
    title: "房东换了收款卡，还顺便换了语气",
    grayEligible: false,
    forcedCost: { amount: 12_000, suffix: "通知真实，而且本期租住费用已经到了必须支付的时间。" },
    variants: {
      scam: {
        truthLabel: "真相 · 房东账号被盗",
        caller: "突然换卡的房东",
        setup: "房东称原银行卡被冻结，要求本月租金改付到亲属账户。",
        signals: ["新账户姓名与合同毫无关系", "对方拒绝接听原号码回拨", "物业称房东本人正在国外无法联系"],
        noise: ["账号保留了全部历史聊天记录", "对方知道房屋维修细节", "新语气被解释为正在开会"],
      },
      genuine: {
        truthLabel: "真相 · 真实收款变更",
        caller: "更换收款账户的房东",
        setup: "房东因账户变更通知你本月使用新的对公代收渠道。",
        signals: ["合同预留电话回拨后本人确认", "物业收到同一书面通知", "新账户属于合同列明的代管公司"],
        noise: ["通知仍然来自聊天软件", "付款截止日就是今天", "账户名称与你熟悉的房东不同"],
      },
    },
    choices: [
      {
        id: "rent-contract",
        label: "按合同预留号码回拨确认",
        hint: "不用聊天窗口里的新联系方式",
        traits: axis(1, -1, -1),
        outcomes: {
          scam: o(-10_000, "原号码也因呼叫转移被接管，你在付出小额订金后发现异常。", genericTips.channel, { mark: "infoLeak" }),
          genuine: o(0, "本人确认账户变更，并补发了可核验的书面通知。", genericTips.channel),
        },
      },
      {
        id: "rent-property",
        label: "向物业和合同代管方共同确认",
        hint: "让线下管理关系提供旁证",
        traits: axis(1, 1, 1),
        outcomes: {
          scam: o(0, "物业联系到真房东，盗号者被迫提前退租。", genericTips.identity, { mark: "socialAudit" }),
          genuine: o(0, "物业与代管方都确认新账户，你获得正式付款凭证。", genericTips.identity, { mark: "socialAudit" }),
        },
      },
      {
        id: "rent-new-card",
        label: "按聊天通知支付本月租金",
        hint: "保存记录，之后补签变更单",
        traits: axis(-1, -1, 1),
        outcomes: {
          scam: o(-45_000, "真房东来收租时，你才发现自己已经给假房东续了一个月。", genericTips.payment),
          genuine: o(-30_000, "账户变更真实，租金也按期离开了余额。", genericTips.payment),
        },
      },
    ],
  },
];

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(rng() * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
}

function resolveChoice(
  blueprint: ChoiceBlueprint,
  truthKind: TruthKind,
  forcedCost?: ForcedCost,
): ResolvedChoice {
  const base = blueprint.outcomes[truthKind];
  const forced = forcedCost && truthKind === "genuine" && base.delta === 0;
  return {
    id: blueprint.id,
    label: blueprint.label,
    hint: blueprint.hint,
    result: forced ? `${base.result} ${forcedCost.suffix}` : base.result,
    tip: base.tip,
    delta: forced ? -forcedCost.amount : base.delta,
    traits: blueprint.traits,
    ...(base.mark ? { mark: base.mark } : {}),
    ...(base.falsePositive ? { falsePositive: true } : {}),
  };
}

function resolveEvent(
  template: EventTemplate,
  truthKind: TruthKind,
  isGray: boolean,
  forced: boolean,
  rng: () => number,
): ResolvedEvent {
  const variant = template.variants[truthKind];
  const signalCount = isGray ? 1 : 2;
  const noiseCount = isGray ? 2 : 1;
  const clues = shuffle(
    [...shuffle(variant.signals, rng).slice(0, signalCount), ...shuffle(variant.noise, rng).slice(0, noiseCount)],
    rng,
  );
  const choices = template.choices.map((choice) =>
    resolveChoice(choice, truthKind, forced ? template.forcedCost : undefined),
  );

  return {
    id: template.id,
    sceneType: template.sceneType,
    icon: template.icon,
    category: template.category,
    caller: variant.caller,
    title: template.title,
    scene: `${variant.setup} ${clues.join("；")}。`,
    truthLabel: variant.truthLabel,
    truthKind,
    isGray,
    choices: shuffle(choices, rng),
    ...(template.emailScenario ? { emailScenario: template.emailScenario } : {}),
  };
}

export function createRun(rng: () => number = Math.random): {
  events: ResolvedEvent[];
  golden: boolean;
  genuineCount: number;
  grayCount: number;
} {
  const golden = rng() < 0.4;
  const candidatePool = golden
    ? EVENT_TEMPLATES
    : EVENT_TEMPLATES.filter((template) => template.forcedCost);
  const selected = shuffle(candidatePool, rng)[0];
  if (!selected) throw new Error("无法生成满足约束的随机事件");

  const isGray = selected.grayEligible && rng() < 0.5;
  const choiceEvent = resolveEvent(selected, "genuine", isGray, !golden, rng);
  const introTemplates = shuffle(
    EVENT_TEMPLATES.filter((template) => template.id !== selected.id),
    rng,
  );
  const [
    emailIntroTemplate,
    smsIntroTemplate,
    chatIntroTemplate,
    audioIntroTemplate,
    dayFiveVideoIntroTemplate,
    daySevenVideoIntroTemplate,
  ] = introTemplates;
  if (
    !emailIntroTemplate
    || !smsIntroTemplate
    || !chatIntroTemplate
    || !audioIntroTemplate
    || !dayFiveVideoIntroTemplate
    || !daySevenVideoIntroTemplate
  ) {
    throw new Error("无法生成场景入场题目");
  }
  const emailIntroTruth: TruthKind = rng() < 0.5 ? "scam" : "genuine";
  const smsIntroTruth: TruthKind = rng() < 0.5 ? "scam" : "genuine";
  const chatIntroTruth: TruthKind = rng() < 0.5 ? "scam" : "genuine";
  const audioIntroTruth: TruthKind = rng() < 0.5 ? "scam" : "genuine";
  const dayFiveVideoIntroTruth: TruthKind = rng() < 0.5 ? "scam" : "genuine";
  const daySevenVideoIntroTruth: TruthKind = rng() < 0.5 ? "scam" : "genuine";
  const emailIntroEvent = resolveEvent(emailIntroTemplate, emailIntroTruth, false, false, rng);
  const smsIntroEvent = resolveEvent(smsIntroTemplate, smsIntroTruth, false, false, rng);
  const chatIntroEvent = resolveEvent(chatIntroTemplate, chatIntroTruth, false, false, rng);
  const audioIntroEvent = resolveEvent(audioIntroTemplate, audioIntroTruth, false, false, rng);
  const dayFiveVideoIntroEvent = resolveEvent(dayFiveVideoIntroTemplate, dayFiveVideoIntroTruth, false, false, rng);
  const daySevenVideoIntroEvent = resolveEvent(daySevenVideoIntroTemplate, daySevenVideoIntroTruth, false, false, rng);
  const emailTemplate = shuffle(EMAIL_PHISHING_TEMPLATES, rng)[0];
  if (!emailTemplate) throw new Error("邮件题库为空");
  const smsScenario = shuffle(SMS_SCENARIO_LIBRARY, rng)[0];
  if (!smsScenario) throw new Error("短信题库为空");
  const wechatScenario = shuffle(WECHAT_SCENARIO_LIBRARY, rng)[0];
  if (!wechatScenario) throw new Error("微信聊天题库为空");
  const selectableVoiceScenarios = VOICE_SCENARIO_LIBRARY.filter((scenario) => scenario.enabled !== false);
  const voiceScenario = shuffle(selectableVoiceScenarios, rng)[0];
  if (!voiceScenario) throw new Error("电话题库为空");
  const shuffledVideoScenarios = shuffle(VIDEO_SCENARIO_LIBRARY, rng);
  const dayFiveVideoScenario = shuffledVideoScenarios[0];
  const daySevenVideoScenario = shuffledVideoScenarios[1] ?? dayFiveVideoScenario;
  if (!dayFiveVideoScenario || !daySevenVideoScenario) throw new Error("视频题库为空");
  const genuineCount = 1;
  const grayCount = Number(isGray);

  const baseAudioEvent = resolveEvent(VOICE_CALL_SCAM_TEMPLATE, "scam", false, false, rng);
  const baseDayFiveVideoEvent = resolveEvent(VIDEO_CALL_SCAM_TEMPLATE, "scam", false, false, rng);
  const baseDaySevenVideoEvent = resolveEvent(VIDEO_CALL_SCAM_TEMPLATE, "scam", false, false, rng);
  const audioEvent: ResolvedEvent = {
    ...baseAudioEvent,
    category: voiceScenario.category,
    caller: voiceScenario.caller,
    title: voiceScenario.title,
    scene: voiceScenario.scene,
    truthLabel: voiceScenario.truthLabel,
    choices: voiceScenario.choices ? shuffle(voiceScenario.choices, rng) : baseAudioEvent.choices,
    introEvent: audioIntroEvent,
    voiceScenario,
  };
  const emailEvent: ResolvedEvent = {
    ...resolveEvent(emailTemplate, "scam", false, false, rng),
    introEvent: emailIntroEvent,
  };
  const smsEvent: ResolvedEvent = {
    ...resolveEvent(SMS_PHISHING_TEMPLATE, "scam", false, false, rng),
    introEvent: smsIntroEvent,
    smsScenario,
  };
  const chatEvent: ResolvedEvent = {
    ...resolveEvent(WECHAT_SCAM_TEMPLATE, "scam", false, false, rng),
    category: wechatScenario.category,
    caller: wechatScenario.caller,
    title: wechatScenario.title,
    scene: wechatScenario.scene,
    truthLabel: wechatScenario.truthLabel,
    choices: [...wechatScenario.choices],
    introEvent: chatIntroEvent,
    wechatScenario,
  };
  const dayFiveVideoEvent: ResolvedEvent = {
    ...baseDayFiveVideoEvent,
    category: dayFiveVideoScenario.category,
    caller: dayFiveVideoScenario.caller,
    title: dayFiveVideoScenario.title,
    scene: dayFiveVideoScenario.scene,
    truthLabel: dayFiveVideoScenario.truthLabel,
    choices: dayFiveVideoScenario.choices ? [...dayFiveVideoScenario.choices] : baseDayFiveVideoEvent.choices,
    introEvent: dayFiveVideoIntroEvent,
    videoScenario: dayFiveVideoScenario,
  };
  const daySevenVideoEvent: ResolvedEvent = {
    ...baseDaySevenVideoEvent,
    category: daySevenVideoScenario.category,
    caller: daySevenVideoScenario.caller,
    title: daySevenVideoScenario.title,
    scene: daySevenVideoScenario.scene,
    truthLabel: daySevenVideoScenario.truthLabel,
    choices: daySevenVideoScenario.choices ? [...daySevenVideoScenario.choices] : baseDaySevenVideoEvent.choices,
    introEvent: daySevenVideoIntroEvent,
    videoScenario: daySevenVideoScenario,
  };
  const events = [
    emailEvent,
    smsEvent,
    chatEvent,
    audioEvent,
    dayFiveVideoEvent,
    choiceEvent,
    daySevenVideoEvent,
  ];

  return { events, golden, genuineCount, grayCount };
}

export const PERSONAS: Record<PersonaKey, Persona> = {
  EDC: {
    key: "EDC",
    name: "人形验证码",
    title: "谁都先证明自己不是骗子",
    strength: "你依靠明确证据独立判断，发现链路不对就及时切断，是骗子最不想打的号码。",
    blindSpot: "你容易相信验证步骤本身，却可能忽略验证页面、客服电话和搜索结果也能一起被伪造。",
    quote: "骗子最怕你，正常客服也有点怕你。",
  },
  EDO: {
    key: "EDO",
    name: "尽调型冒险家",
    title: "文件看完了，机会还要追",
    strength: "你愿意继续探索，但会自己拆解账户、合同和逻辑链，通常能比别人更早发现断点。",
    blindSpot: "材料越完整，你越容易把“能够核验”误认为“已经核验”，忘了证据也可能同源伪造。",
    quote: "你不是不赌，只是要求赌场先交审计报告。",
  },
  ESC: {
    key: "ESC",
    name: "群聊公证处",
    title: "一笔转账，八个人会审",
    strength: "你重视证据，也善于快速拉入可信的人共同判断，能让多数冒充骗局当场见光。",
    blindSpot: "当整个群聊、同事和所谓管理员都在互相作证时，你可能忘记他们也可能来自同一套剧本。",
    quote: "一笔转账拉八个人会审，骗子熬不过第三个 @。",
  },
  ESO: {
    key: "ESO",
    name: "温柔审计员",
    title: "我相信你，但请先提供凭证",
    strength: "你愿意把话听完，再和可信的人一起补齐证据链，常能兼顾善意与安全。",
    blindSpot: "对方越配合核验，你越容易把配合本身当成可信；真正危险的剧本往往准备好了每个回答。",
    quote: "我相信你，但请把凭证、流水和联系人都发群里。",
  },
  IDC: {
    key: "IDC",
    name: "断网保平安",
    title: "我不知道真假，所以先都不要",
    strength: "你对违和感反应很快，也能独立切断高压沟通，很少被一句催促推着付款。",
    blindSpot: "长期依赖立即切断，可能让你在真正必须处理的账户风险上，也一起切断了有效信息。",
    quote: "骗子骗不到你，正常客服也联系不上你。",
  },
  IDO: {
    key: "IDO",
    name: "阴谋论冲浪者",
    title: "公开消息我不信，内幕我再看看",
    strength: "你擅长独自捕捉话术里的违和感，也愿意顺藤摸瓜，普通权威催促很难控制你。",
    blindSpot: "只要信息带着“别人不知道”的味道，你可能把怀疑精神变成新的信任入口。",
    quote: "你怀疑全世界，唯独差点信了教你怀疑的人。",
  },
  ISC: {
    key: "ISC",
    name: "善意防火墙",
    title: "忙可以帮，权限不能给",
    strength: "你对关系变化很敏感，也愿意听取身边人的提醒；一旦觉得越界，就能迅速守住边界。",
    blindSpot: "当请求足够小、足够像人情，你可能认为只是开了一条缝，却没发现缝后面连接着整套权限。",
    quote: "忙可以帮，验证码不行；人情归人情，权限归权限。",
  },
  ISO: {
    key: "ISO",
    name: "人情梭哈王",
    title: "我信的是人，不是流程",
    strength: "你能从语气和关系里捕捉细节，也愿意借助熟人圈继续追查，真实求助很少被你冷漠错过。",
    blindSpot: "当熟悉感、紧急感和承诺同时出现，你可能为了维护关系而把核验拖到付款之后。",
    quote: "骗子只要叫你一声哥，话术成本立省一半。",
  },
};

export function personaKeyFromScores(scores: AxisScores, fallback: AxisScores = axis(0, 0, 0)): PersonaKey {
  const evidence = scores.evidence > 0 || (scores.evidence === 0 && fallback.evidence >= 0) ? "E" : "I";
  const social = scores.social > 0 || (scores.social === 0 && fallback.social > 0) ? "S" : "D";
  const observe = scores.observe > 0 || (scores.observe === 0 && fallback.observe > 0) ? "O" : "C";
  return `${evidence}${social}${observe}` as PersonaKey;
}
