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
    ...resolveEvent(VIDEO_CALL_SCAM_TEMPLATE, "scam", false, false, rng),
    category: dayFiveVideoScenario.category,
    caller: dayFiveVideoScenario.caller,
    title: dayFiveVideoScenario.title,
    scene: dayFiveVideoScenario.scene,
    truthLabel: dayFiveVideoScenario.truthLabel,
    introEvent: dayFiveVideoIntroEvent,
    videoScenario: dayFiveVideoScenario,
  };
  const daySevenVideoEvent: ResolvedEvent = {
    ...resolveEvent(VIDEO_CALL_SCAM_TEMPLATE, "scam", false, false, rng),
    category: daySevenVideoScenario.category,
    caller: daySevenVideoScenario.caller,
    title: daySevenVideoScenario.title,
    scene: daySevenVideoScenario.scene,
    truthLabel: daySevenVideoScenario.truthLabel,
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
