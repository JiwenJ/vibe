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

export type EventTemplate = {
  id: string;
  icon: string;
  category: string;
  title: string;
  grayEligible: boolean;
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

export type ResolvedEvent = {
  id: string;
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

export type BossOutcome = "counter" | "contain" | "fall";

export type BossChoice = ResolvedChoice & {
  bossOutcome: BossOutcome;
  ending: string;
};

export type BossEvent = {
  id: string;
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
  boss: BossEvent;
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

export const EVENT_TEMPLATES: EventTemplate[] = [
  {
    id: "refund",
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

function drawGenuineCount(rng: () => number) {
  const value = rng();
  if (value < 0.25) return 1;
  if (value < 0.75) return 2;
  return 3;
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
    icon: template.icon,
    category: template.category,
    caller: variant.caller,
    title: template.title,
    scene: `${variant.setup} ${clues.join("；")}。`,
    truthLabel: variant.truthLabel,
    truthKind,
    isGray,
    choices: shuffle(choices, rng),
  };
}

export function createRun(rng: () => number = Math.random): {
  events: ResolvedEvent[];
  golden: boolean;
  genuineCount: number;
  grayCount: number;
} {
  const golden = rng() < 0.4;
  const genuineCount = drawGenuineCount(rng);
  const grayCount = rng() < 0.5 ? 1 : 2;
  let selected: EventTemplate[] = [];

  for (let attempt = 0; attempt < 200; attempt += 1) {
    const candidate = shuffle(EVENT_TEMPLATES, rng).slice(0, 6);
    const hasGrayPool = candidate.filter((template) => template.grayEligible).length >= 2;
    const hasForcedCost = candidate.some((template) => template.forcedCost);
    if (hasGrayPool && (golden || hasForcedCost)) {
      selected = candidate;
      break;
    }
  }

  if (selected.length !== 6) {
    throw new Error("无法生成满足约束的事件组");
  }

  const forcedCandidates = selected
    .map((template, index) => ({ template, index }))
    .filter(({ template }) => template.forcedCost);
  const forcedIndex = golden
    ? -1
    : forcedCandidates[Math.floor(rng() * forcedCandidates.length)].index;
  const genuineIndices = new Set<number>();
  if (forcedIndex >= 0) genuineIndices.add(forcedIndex);
  for (const index of shuffle([0, 1, 2, 3, 4, 5], rng)) {
    if (genuineIndices.size >= genuineCount) break;
    genuineIndices.add(index);
  }

  const grayIndices = new Set(
    shuffle(
      selected
        .map((template, index) => ({ template, index }))
        .filter(({ template }) => template.grayEligible)
        .map(({ index }) => index),
      rng,
    ).slice(0, grayCount),
  );

  const events = selected.map((template, index) =>
    resolveEvent(
      template,
      genuineIndices.has(index) ? "genuine" : "scam",
      grayIndices.has(index),
      index === forcedIndex,
      rng,
    ),
  );

  return { events, golden, genuineCount, grayCount };
}

const bossChoice = (
  id: string,
  label: string,
  hint: string,
  result: string,
  tip: string,
  delta: number,
  bossOutcome: BossOutcome,
  ending: string,
): BossChoice => ({
  id,
  label,
  hint,
  result,
  tip,
  delta,
  traits: axis(0, 0, 0),
  bossOutcome,
  ending,
});

const boss = (
  id: string,
  icon: string,
  category: string,
  caller: string,
  title: string,
  scene: string,
  choices: BossChoice[],
): BossEvent => ({
  id,
  icon,
  category,
  caller,
  title,
  scene,
  truthLabel: "真相 · 针对你盲区设计的骗局",
  choices,
});

export const PERSONAS: Record<PersonaKey, Persona> = {
  EDC: {
    key: "EDC",
    name: "人形验证码",
    title: "谁都先证明自己不是骗子",
    strength: "你依靠明确证据独立判断，发现链路不对就及时切断，是骗子最不想打的号码。",
    blindSpot: "你容易相信验证步骤本身，却可能忽略验证页面、客服电话和搜索结果也能一起被伪造。",
    quote: "骗子最怕你，正常客服也有点怕你。",
    boss: boss(
      "boss-edc", "🪪", "专属 Boss · 伪造验证", "反诈认证中心", "请按官方流程证明你没有被骗",
      "页面、备案截图和客服电话彼此印证，只要求你完成一次安全认证。",
      [
        bossChoice("edc-counter", "关闭页面，手动输入官方网址", "重建验证起点", "真正的网站没有这项认证。你验证了验证工具本身。", genericTips.channel, 0, "counter", "人形验证码升级为双重认证"),
        bossChoice("edc-contain", "只填写非敏感信息观察", "控制暴露范围", "你没交出验证码，却提供了足够生成下一轮精准话术的信息。", genericTips.identity, -12_000, "contain", "你通过了假考场的半场考试"),
        bossChoice("edc-fall", "页面备案齐全，完成全部认证", "相信验证体系", "最后一步读取短信，你的六道防线同时替骗子开门。", genericTips.payment, -55_000, "fall", "你败给了最像防线的入口"),
      ],
    ),
  },
  EDO: {
    key: "EDO",
    name: "尽调型冒险家",
    title: "文件看完了，机会还要追",
    strength: "你愿意继续探索，但会自己拆解账户、合同和逻辑链，通常能比别人更早发现断点。",
    blindSpot: "材料越完整，你越容易把“能够核验”误认为“已经核验”，忘了证据也可能同源伪造。",
    quote: "你不是不赌，只是要求赌场先交审计报告。",
    boss: boss(
      "boss-edo", "🗂️", "专属 Boss · 完美项目", "带着 86 页报告的学长", "所有证据都齐了，只差你的钱",
      "营业执照、客户合同和退出方案互相印证，今晚签约还能拿创始份额。",
      [
        bossChoice("edo-counter", "查原始登记与对公账户关系", "绕开材料本身", "主体存在，但收款账户与主体毫无关系。精装骗局败给普通账户名。", genericTips.channel, 0, "counter", "尽调终于查到了材料之外"),
        bossChoice("edo-contain", "小额入股后继续观察", "用仓位换信息", "小额分红顺利到账，你在加仓前停手，仍交了一笔昂贵学费。", genericTips.payment, -20_000, "contain", "你控制住了仓位，没控制住好奇"),
        bossChoice("edo-fall", "报告完整，直接认购创始份额", "相信证据体系", "你买下了 86 页排版精美的 PDF，以及一个打不开的网址。", genericTips.channel, -65_000, "fall", "你被附件数量击穿"),
      ],
    ),
  },
  ESC: {
    key: "ESC",
    name: "群聊公证处",
    title: "一笔转账，八个人会审",
    strength: "你重视证据，也善于快速拉入可信的人共同判断，能让多数冒充骗局当场见光。",
    blindSpot: "当整个群聊、同事和所谓管理员都在互相作证时，你可能忘记他们也可能来自同一套剧本。",
    quote: "一笔转账拉八个人会审，骗子熬不过第三个 @。",
    boss: boss(
      "boss-esc", "👥", "专属 Boss · 全员作证", "新建项目群里的所有同事", "群里每个人都确认领导正在等款",
      "头像、历史消息和组织架构一应俱全，群管理员还贴出了加急采购单。",
      [
        bossChoice("esc-counter", "退出群聊，联系原组织通讯录", "验证群聊之外的人", "原同事均未入群，这是一间由骗子全员出演的办公室。", genericTips.channel, 0, "counter", "群聊公证处完成了场外公证"),
        bossChoice("esc-contain", "暂停付款并要求线下确认", "让群体压力停下来", "骗局没拿到大款，但你为一笔假订金付出了真实代价。", genericTips.urgency, -10_000, "contain", "你把群聊按下了暂停键"),
        bossChoice("esc-fall", "全员都确认，按群公告付款", "相信集体证词", "群里十个人一致通过，你成为唯一真实出资人。", genericTips.identity, -55_000, "fall", "你被一场全票表决带走"),
      ],
    ),
  },
  ESO: {
    key: "ESO",
    name: "温柔审计员",
    title: "我相信你，但请先提供凭证",
    strength: "你愿意把话听完，再和可信的人一起补齐证据链，常能兼顾善意与安全。",
    blindSpot: "对方越配合核验，你越容易把配合本身当成可信；真正危险的剧本往往准备好了每个回答。",
    quote: "我相信你，但请把凭证、流水和联系人都发群里。",
    boss: boss(
      "boss-eso", "📋", "专属 Boss · 满分配合", "主动提供全部证明的公益负责人", "你想核验什么，我都配合",
      "病历、身份证和机构证明都能查到，每个联系电话也都有人接听。",
      [
        bossChoice("eso-counter", "从公开总机联系医院和机构", "换掉对方提供的联系人", "公开机构查无此人，之前每个电话都属于同一支表演团队。", genericTips.channel, 0, "counter", "你的善意终于找对了地址"),
        bossChoice("eso-contain", "先代付一部分并继续确认", "降低单次暴露", "对方感谢你的谨慎，然后带着一半善意消失。", genericTips.payment, -15_000, "contain", "你给骗局打了五折"),
        bossChoice("eso-fall", "材料全部通过，立即救急", "接受完整证据链", "证明都是真的，只是属于另一个完全不知情的人。", genericTips.identity, -50_000, "fall", "你被满分配合反向审计"),
      ],
    ),
  },
  IDC: {
    key: "IDC",
    name: "断网保平安",
    title: "我不知道真假，所以先都不要",
    strength: "你对违和感反应很快，也能独立切断高压沟通，很少被一句催促推着付款。",
    blindSpot: "长期依赖立即切断，可能让你在真正必须处理的账户风险上，也一起切断了有效信息。",
    quote: "骗子骗不到你，正常客服也联系不上你。",
    boss: boss(
      "boss-idc", "🔌", "专属 Boss · 必须处理", "确实存在异常的银行提醒", "这次账单里真的多出一笔陌生消费",
      "客服来电协助冻结，你本能地认为仍是骗局，但银行 App 也亮起了异常提示。",
      [
        bossChoice("idc-counter", "挂断来电，自己打开银行 App 冻结", "拒绝来电但处理风险", "消费被及时拦截，来电号码随后被标记为诈骗。", genericTips.channel, 0, "counter", "你学会了安全地重新联网"),
        bossChoice("idc-contain", "先锁卡，明天再去柜台", "先止损再延后处理", "后续消费被拦住，原交易进入漫长申诉。", genericTips.urgency, -9_999, "contain", "你用时间换回了大部分余额"),
        bossChoice("idc-fall", "全部不理，陌生提醒一律删除", "彻底切断所有入口", "骗子没骗到你，盗刷者却顺利完成了真实交易。", genericTips.identity, -45_000, "fall", "你躲开了骗子，也躲开了银行"),
      ],
    ),
  },
  IDO: {
    key: "IDO",
    name: "阴谋论冲浪者",
    title: "公开消息我不信，内幕我再看看",
    strength: "你擅长独自捕捉话术里的违和感，也愿意顺藤摸瓜，普通权威催促很难控制你。",
    blindSpot: "只要信息带着“别人不知道”的味道，你可能把怀疑精神变成新的信任入口。",
    quote: "你怀疑全世界，唯独差点信了教你怀疑的人。",
    boss: boss(
      "boss-ido", "🕳️", "专属 Boss · 反诈内幕", "自称前诈骗园区技术员", "官方不会告诉你的反诈赚钱法",
      "爆料者称能利用诈骗平台漏洞反向套钱，并反复提醒你别信任何官方解释。",
      [
        bossChoice("ido-counter", "把线索交给警方，不参与资金操作", "继续追查但退出资金链", "对方听见警方两个字就下线，你没发财，也没成为同伙。", genericTips.channel, 0, "counter", "你终于怀疑了内幕本身"),
        bossChoice("ido-contain", "继续观察群里成功案例", "只看不转账", "所有成功者都只存在于这个群，你仍为所谓验证工具付了一笔费用。", genericTips.identity, -12_000, "contain", "你在内幕门口刹住了"),
        bossChoice("ido-fall", "投入资金反薅骗子", "用内幕对抗内幕", "你没有薅到骗子，只帮助骗子完成了本月 KPI。", genericTips.payment, -50_000, "fall", "你被反诈概念诈骗"),
      ],
    ),
  },
  ISC: {
    key: "ISC",
    name: "善意防火墙",
    title: "忙可以帮，权限不能给",
    strength: "你对关系变化很敏感，也愿意听取身边人的提醒；一旦觉得越界，就能迅速守住边界。",
    blindSpot: "当请求足够小、足够像人情，你可能认为只是开了一条缝，却没发现缝后面连接着整套权限。",
    quote: "忙可以帮，验证码不行；人情归人情，权限归权限。",
    boss: boss(
      "boss-isc", "🐾", "专属 Boss · 温水求助", "每天帮你拿快递的邻居", "不借钱，只帮我收一个验证码",
      "熟悉的邻居说手机坏了，只需要你代收一个验证码，绝不涉及转账。",
      [
        bossChoice("isc-counter", "拒绝验证码，改为当面帮忙", "保留善意，换掉方式", "邻居本人根本没发消息，账号已经被盗。", genericTips.identity, 0, "counter", "你的善意成功绕过了权限"),
        bossChoice("isc-contain", "先问清用途，但不转发验证码", "继续了解并守住边界", "解释非常合理，你仍没有转发；账号安全，但资料已暴露一部分。", genericTips.identity, -8_000, "contain", "你靠边界赢过了故事"),
        bossChoice("isc-fall", "一个验证码而已，转发给他", "完成这件小忙", "验证码被用于重置账户，小请求打开了一整扇门。", genericTips.payment, -45_000, "fall", "你败给了那条猫缝"),
      ],
    ),
  },
  ISO: {
    key: "ISO",
    name: "人情梭哈王",
    title: "我信的是人，不是流程",
    strength: "你能从语气和关系里捕捉细节，也愿意借助熟人圈继续追查，真实求助很少被你冷漠错过。",
    blindSpot: "当熟悉感、紧急感和承诺同时出现，你可能为了维护关系而把核验拖到付款之后。",
    quote: "骗子只要叫你一声哥，话术成本立省一半。",
    boss: boss(
      "boss-iso", "💞", "专属 Boss · 爱情投资", "准备和你见面的灵魂伴侣", "我们的未来，就差这最后一笔",
      "对方称共同账户即将解锁，只要补齐保证金，明天就带着全部资金来见你。",
      [
        bossChoice("iso-counter", "让对方线下见面后再处理", "让关系先回到现实", "对方从深情转为愤怒，最后从好友列表里退休。", genericTips.identity, 0, "counter", "你终于让爱情先落地"),
        bossChoice("iso-contain", "请共同朋友一起判断", "借一颗冷静大脑", "朋友三十秒指出漏洞，你为此前泄露的信息付出小额止损。", genericTips.identity, -10_000, "contain", "你被朋友强制平仓"),
        bossChoice("iso-fall", "转账，不能辜负这段关系", "全押共同未来", "未来没有来，保证金倒是准时离开了你。", genericTips.payment, -60_000, "fall", "你为不存在的未来买单"),
      ],
    ),
  },
};

export function personaKeyFromScores(scores: AxisScores, fallback: AxisScores = axis(0, 0, 0)): PersonaKey {
  const evidence = scores.evidence > 0 || (scores.evidence === 0 && fallback.evidence >= 0) ? "E" : "I";
  const social = scores.social > 0 || (scores.social === 0 && fallback.social > 0) ? "S" : "D";
  const observe = scores.observe > 0 || (scores.observe === 0 && fallback.observe > 0) ? "O" : "C";
  return `${evidence}${social}${observe}` as PersonaKey;
}

export function createBoss(personaKey: PersonaKey, rng: () => number = Math.random): BossEvent {
  const source = PERSONAS[personaKey].boss;
  return { ...source, choices: shuffle(source.choices, rng) };
}
