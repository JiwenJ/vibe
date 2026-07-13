export type TraitScores = {
  trust: number;
  evidence: number;
  risk: number;
};

export type StatusId =
  | "cautious"
  | "greed"
  | "overheated"
  | "softHeart"
  | "socialAudit"
  | "screenShare"
  | "familyWatch";

export type GameChoice = {
  label: string;
  hint: string;
  result: string;
  tip: string;
  delta: number;
  traits: TraitScores;
  addStatus?: StatusId;
};

export type GameEvent = {
  id: string;
  icon: string;
  category: string;
  caller: string;
  title: string;
  scene: string;
  choices: GameChoice[];
};

export type BossGrade = "win" | "mixed" | "lose";

export type BossChoice = GameChoice & {
  grade: BossGrade;
  ending: string;
};

export type BossEvent = Omit<GameEvent, "choices"> & {
  choices: BossChoice[];
};

export type PersonaKey =
  | "TER"
  | "TES"
  | "TIR"
  | "TIS"
  | "GER"
  | "GES"
  | "GIR"
  | "GIS";

export type Persona = {
  key: PersonaKey;
  name: string;
  title: string;
  strength: string;
  blindSpot: string;
  quote: string;
  boss: BossEvent;
};

export const STATUS_META: Record<StatusId, { icon: string; name: string; description: string }> = {
  cautious: {
    icon: "👀",
    name: "草木皆兵",
    description: "直接拒绝更安心，但也更容易错过真机会。",
  },
  greed: {
    icon: "🤑",
    name: "占便宜上瘾",
    description: "高风险选择的收益和损失都会被放大。",
  },
  overheated: {
    icon: "🧠",
    name: "脑子过热",
    description: "继续核验会额外消耗精力折算金。",
  },
  softHeart: {
    icon: "💗",
    name: "心软通道",
    description: "遇到求助时，你更容易先帮忙再思考。",
  },
  socialAudit: {
    icon: "📣",
    name: "社交性核验",
    description: "你愿意当众求证，偶尔也会当众社死。",
  },
  screenShare: {
    icon: "📱",
    name: "共享屏幕后遗症",
    description: "看见远程协助四个字就开始心跳加速。",
  },
  familyWatch: {
    icon: "👪",
    name: "家族群重点保护对象",
    description: "家人会帮你止损，但全家都知道了。",
  },
};

const score = (trust: number, evidence: number, risk: number): TraitScores => ({
  trust,
  evidence,
  risk,
});

export const EVENTS: GameEvent[] = [
  {
    id: "refund",
    icon: "🎧",
    category: "客服退款",
    caller: "工号 9527 的金牌客服",
    title: "深夜退款，比前任回消息还快",
    scene:
      "你刚躺下，客服准确说出你的商品和收货地址，称平台要给你三倍赔偿，但必须马上打开屏幕共享完成认证。",
    choices: [
      {
        label: "挂断，自己打开订单平台",
        hint: "安全，但折腾",
        result: "平台里风平浪静。你浪费了十分钟，但保住了银行卡的尊严。",
        tip: "退款应从原平台入口核验，不开启屏幕共享。",
        delta: -600,
        traits: score(-1, 1, -1),
        addStatus: "cautious",
      },
      {
        label: "先共享屏幕，看看他想干嘛",
        hint: "好奇心也是成本",
        result: "你看懂了他的套路，他也顺便看懂了你的验证码。",
        tip: "验证码、密码和屏幕内容都不应向陌生人展示。",
        delta: -16000,
        traits: score(1, -1, 1),
        addStatus: "screenShare",
      },
      {
        label: "让他先报退款单号",
        hint: "反向盘问",
        result: "对方报得很流利，但你发现订单页面根本没有这个字段。电话突然断了。",
        tip: "能说出个人信息不代表对方可信，仍需从官方渠道核验。",
        delta: -1200,
        traits: score(0, 1, 0),
        addStatus: "overheated",
      },
    ],
  },
  {
    id: "leader-order",
    icon: "🦀",
    category: "冒充领导",
    caller: "头像换成山水画的领导",
    title: "组织现在急需六箱帝王蟹",
    scene:
      "领导私聊你：接待很急，财务流程明天补。先垫 18,000 元，下午开会时重点表扬你。头像、语气、标点都很像。",
    choices: [
      {
        label: "直接打电话确认",
        hint: "可能打扰领导",
        result: "真领导正在午睡，醒来后先骂骗子，再顺手骂了你一句。钱保住了。",
        tip: "涉及转账时，应通过原有联系方式二次确认。",
        delta: -1000,
        traits: score(-1, 1, -1),
      },
      {
        label: "先垫钱，别耽误接待",
        hint: "职场忠诚测试",
        result: "你没有等来表扬，只等来了真的领导问：帝王蟹呢？",
        tip: "临时换号、越级转账和催促保密是高风险组合。",
        delta: -18000,
        traits: score(1, -1, 1),
        addStatus: "softHeart",
      },
      {
        label: "拉进工作群公开确认",
        hint: "安全但社死",
        result: "骗子秒退群。领导回复了一个问号，全公司都看见了你的帝王蟹。",
        tip: "公开交叉核验可以快速拆穿冒充身份。",
        delta: -2200,
        traits: score(0, 1, -1),
        addStatus: "socialAudit",
      },
    ],
  },
  {
    id: "romance",
    icon: "💌",
    category: "情感诈骗",
    caller: "认识 21 天的灵魂伴侣",
    title: "爱是真的，机票差额也是真的贵",
    scene:
      "对方说已经买好机票来见你，但银行卡突然被冻结，只差 8,888 元就能改签。视频里的人确实是他，只是画面总有一点卡。",
    choices: [
      {
        label: "让他到机场柜台再联系",
        hint: "延迟浪漫",
        result: "航班起飞了，你的爱情还停在加载页面。对方随后人间蒸发。",
        tip: "网恋关系涉及金钱时，应暂停并进行多渠道核验。",
        delta: -900,
        traits: score(-1, 1, -1),
        addStatus: "cautious",
      },
      {
        label: "转账，爱情不能卡在 8,888",
        hint: "浪漫梭哈",
        result: "转账成功后，对方又发现还差 6,666 元燃油附加费。爱情开始按套餐收费。",
        tip: "以见面、急病或机票为由反复借钱，是常见情感诈骗信号。",
        delta: -8888,
        traits: score(1, -1, 1),
        addStatus: "softHeart",
      },
      {
        label: "请共同好友现场接机",
        hint: "把浪漫外包给证据",
        result: "对方拒绝提供航班号，并指责你根本不懂爱。证据赢了，爱情输了。",
        tip: "真实行程应能通过航班、现场联系人等独立信息核验。",
        delta: -1800,
        traits: score(0, 1, 0),
        addStatus: "overheated",
      },
    ],
  },
  {
    id: "investment",
    icon: "📈",
    category: "投资理财",
    caller: "朋友圈年化 300% 的王老师",
    title: "最后一班财富自由列车",
    scene:
      "群里所有人都在晒收益，王老师说今天是内部通道关闭前最后十分钟。最低入金 20,000 元，错过只能继续上班。",
    choices: [
      {
        label: "查资质、查平台、查资金去向",
        hint: "列车可能先开走",
        result: "所谓牌照图片来自搜索结果第一页。你没发财，但明天还拥有工作。",
        tip: "投资前应核验机构资质，拒绝向个人或陌生账户转账。",
        delta: -1500,
        traits: score(-1, 1, -1),
        addStatus: "overheated",
      },
      {
        label: "先投两万试试水",
        hint: "富贵险中求",
        result: "账户数字涨得飞快，提现按钮却开始维护。你的钱进入了永久牛市。",
        tip: "虚假投资平台常用可控的账面盈利诱导继续入金。",
        delta: -20000,
        traits: score(1, -1, 1),
        addStatus: "greed",
      },
      {
        label: "在群里问谁成功提现过",
        hint: "公开求证",
        result: "十二个人同时发来到账截图，连手机电量都一模一样。",
        tip: "群聊成员和收益截图可能批量伪造，不能作为独立证据。",
        delta: -800,
        traits: score(0, 1, 0),
        addStatus: "socialAudit",
      },
    ],
  },
  {
    id: "express",
    icon: "📦",
    category: "快递理赔",
    caller: "自称物流赔付中心",
    title: "你的空气炸锅在半路壮烈牺牲",
    scene:
      "快递员称包裹已被压成铁饼，主动赔你 1,999 元。只要扫描二维码，输入银行卡和短信验证码即可到账。",
    choices: [
      {
        label: "去购物平台找售后",
        hint: "慢一点，稳一点",
        result: "包裹下午正常送到。空气炸锅完好，诈骗员的业绩受损。",
        tip: "物流理赔应通过购物平台或官方客服渠道处理。",
        delta: -500,
        traits: score(-1, 1, -1),
      },
      {
        label: "扫码，赔偿不要白不要",
        hint: "一键领取风险",
        result: "赔偿没到账，你倒替陌生支付签了一个快捷协议。",
        tip: "陌生二维码和验证码可能用于授权支付，而不是收款。",
        delta: -12000,
        traits: score(1, -1, 1),
        addStatus: "greed",
      },
      {
        label: "让他原路退款",
        hint: "不给新的支付信息",
        result: "对方解释了七分钟为什么不能原路退，最后被自己绕晕并挂断。",
        tip: "正规退款通常无需提供验证码或开启远程操作。",
        delta: -700,
        traits: score(0, 1, 0),
      },
    ],
  },
  {
    id: "safe-account",
    icon: "⚖️",
    category: "冒充公检法",
    caller: "语气很重的办案人员",
    title: "你的银行卡涉嫌一桩你没听说过的大案",
    scene:
      "对方准确报出你的身份证尾号，要求你独自进入安静房间，将资金转入所谓安全账户配合审查，并强调不得告诉任何人。",
    choices: [
      {
        label: "挂断后拨打官方公开电话",
        hint: "重新建立可信渠道",
        result: "真正的工作人员告诉你：不存在所谓安全账户。你第一次觉得忙音如此悦耳。",
        tip: "公检法不会通过电话要求转账至安全账户。",
        delta: -600,
        traits: score(-1, 1, -1),
        addStatus: "cautious",
      },
      {
        label: "按要求转账自证清白",
        hint: "服从权威",
        result: "你证明了自己很配合，也证明了骗子选人很准。",
        tip: "保密、隔离和转账同时出现时，应立即中断联系并报警咨询。",
        delta: -30000,
        traits: score(1, -1, 1),
        addStatus: "screenShare",
      },
      {
        label: "要求线下到办公地点处理",
        hint: "把电话变成现实",
        result: "对方说全国办公楼都在装修。你建议他先解决工程款，电话挂断了。",
        tip: "涉及执法事项，应通过公开渠道和线下正规地点核实。",
        delta: -1000,
        traits: score(0, 1, 0),
      },
    ],
  },
  {
    id: "friend-loan",
    icon: "🧑‍🤝‍🧑",
    category: "熟人借款",
    caller: "十年没联系的高中同桌",
    title: "换了头像，但没换我们坚固的友谊",
    scene:
      "老同学突然发来婚礼现场照片，说礼金周转差 6,000 元，晚上就还。账号和语气都对，甚至记得你高二逃课那次。",
    choices: [
      {
        label: "拨语音问那次逃课细节",
        hint: "友谊突击考试",
        result: "对方拒接并说现场太吵。你打给旧号码，真同桌正在家里打游戏。",
        tip: "熟人账号也可能被盗，借款前应通过原号码核实。",
        delta: -600,
        traits: score(-1, 1, -1),
      },
      {
        label: "先转过去，别让朋友难堪",
        hint: "人情优先",
        result: "朋友没有难堪，因为朋友根本不知道。真正难堪的是你的余额。",
        tip: "紧急借款与更换收款账户同时出现时必须二次确认。",
        delta: -6000,
        traits: score(1, -1, 1),
        addStatus: "softHeart",
      },
      {
        label: "在同学群里问谁也收到了",
        hint: "集体拆穿",
        result: "半个班都收到了同样的婚礼照片。班主任再次出面维持纪律。",
        tip: "交叉询问共同联系人，能有效识别盗号冒充。",
        delta: -1200,
        traits: score(0, 1, -1),
        addStatus: "socialAudit",
      },
    ],
  },
  {
    id: "prize",
    icon: "🏆",
    category: "中奖诈骗",
    caller: "宇宙级短视频颁奖中心",
    title: "恭喜你成为第 88,888 位幸运观众",
    scene:
      "你获得一台旗舰手机和 20,000 元现金，只需先交 2,999 元个人所得税。倒计时结束后奖品将自动顺延给下一个幸运儿。",
    choices: [
      {
        label: "关掉页面，当没这回事",
        hint: "也可能错过好运",
        result: "倒计时归零后又从十分钟重新开始。宇宙允许你无限后悔。",
        tip: "要求先缴费再领奖，是典型中奖诈骗特征。",
        delta: 0,
        traits: score(-1, 0, -1),
        addStatus: "cautious",
      },
      {
        label: "交税，旗舰机值得赌一把",
        hint: "幸运需要本金",
        result: "客服说还要补 1,888 元公证费。你的幸运采用订阅制。",
        tip: "正规奖项不会要求向私人账户预付税费或保证金。",
        delta: -2999,
        traits: score(1, -1, 1),
        addStatus: "greed",
      },
      {
        label: "查活动官网和主办方信息",
        hint: "把惊喜送去审计",
        result: "官网成立于昨天，办公地址是一家麻辣烫。老板表示没送过手机。",
        tip: "应从独立渠道核验活动主体，而不是点击对方提供的链接。",
        delta: -900,
        traits: score(0, 1, 0),
        addStatus: "overheated",
      },
    ],
  },
  {
    id: "part-time",
    icon: "🧾",
    category: "兼职刷单",
    caller: "日结八百的招聘专员",
    title: "动动手指，月入过万，老板先给你鼓掌",
    scene:
      "对方让你先做一笔 200 元体验单，几分钟后真的返了 230 元。接下来是 12,000 元团队任务，完成才能一起提现。",
    choices: [
      {
        label: "拿着 30 元收益立即退出",
        hint: "见好就收",
        result: "你赚到一顿早餐，也被移出群聊。骗子第一次为获客成本流泪。",
        tip: "小额返利常用于建立信任，后续大额任务才是陷阱。",
        delta: 30,
        traits: score(-1, 1, -1),
      },
      {
        label: "追加 12,000 元完成大单",
        hint: "已经验证过一次",
        result: "系统提示任务数据异常，需要再补 18,000 元解冻。",
        tip: "刷单本身风险高，要求垫资和解冻提现是常见诈骗结构。",
        delta: -12000,
        traits: score(1, -1, 1),
        addStatus: "greed",
      },
      {
        label: "搜索群里晒收益的人",
        hint: "检查群众演员",
        result: "三个头像来自同一套网图，群里却还在整齐地说老师牛。",
        tip: "群聊里的成功案例可能由诈骗团伙统一扮演。",
        delta: -700,
        traits: score(0, 1, 0),
        addStatus: "socialAudit",
      },
    ],
  },
  {
    id: "game-trade",
    icon: "🎮",
    category: "游戏交易",
    caller: "急退游的满级大神",
    title: "绝版账号骨折价，今天不买明天退坑",
    scene:
      "一个价值上万的游戏账号只卖 3,000 元。卖家展示了登录视频，但坚持脱离平台交易，还承诺身份证照片也可以发给你。",
    choices: [
      {
        label: "只走官方交易平台",
        hint: "贵，但有申诉",
        result: "卖家痛斥平台手续费没人性，然后迅速把你拉黑。",
        tip: "虚拟物品交易应使用具备担保和申诉机制的正规平台。",
        delta: -500,
        traits: score(-1, 1, -1),
      },
      {
        label: "私下转账抢下绝版号",
        hint: "低价不等人",
        result: "账号登录成功五分钟后被原主人找回。你体验了一次限时皮肤。",
        tip: "私下交易缺少担保，截图和短暂登录不能证明长期控制权。",
        delta: -3000,
        traits: score(1, -1, 1),
        addStatus: "greed",
      },
      {
        label: "要求先改绑全部信息",
        hint: "技术核验",
        result: "对方发来一套改绑教程，最后一步仍然是先转账。",
        tip: "身份证照片也可能盗用，核心仍是使用正规担保渠道。",
        delta: -800,
        traits: score(0, 1, 0),
        addStatus: "overheated",
      },
    ],
  },
  {
    id: "deepfake",
    icon: "🎭",
    category: "AI 换脸",
    caller: "视频里一脸焦急的表弟",
    title: "脸是他的，声音是他的，钱想进别人的卡",
    scene:
      "表弟打来短视频，说自己在外地发生事故，需要你马上向朋友账户转 25,000 元。画面里的人会眨眼，也会叫你的小名。",
    choices: [
      {
        label: "挂断，用旧号码回拨",
        hint: "破坏紧急感",
        result: "真表弟正在健身房举铁。他听完后先感谢你，再问视频里的自己帅不帅。",
        tip: "即使视频和声音逼真，也应通过原号码或其他亲友复核。",
        delta: -500,
        traits: score(-1, 1, -1),
      },
      {
        label: "先转钱，救人要紧",
        hint: "紧急优先",
        result: "钱到账后，视频里的表弟突然网卡，再也没有连回来。",
        tip: "AI 能伪造脸和声音，紧急转账必须进行独立渠道确认。",
        delta: -25000,
        traits: score(1, -1, 1),
        addStatus: "softHeart",
      },
      {
        label: "问一个只有你们知道的问题",
        hint: "秘密口令",
        result: "对方答对了小名，却答错了童年糗事。家庭数据库暂时守住了。",
        tip: "私密问题有帮助，但仍应配合回拨和多方确认。",
        delta: -1200,
        traits: score(0, 1, 0),
        addStatus: "overheated",
      },
    ],
  },
  {
    id: "rent",
    icon: "🏠",
    category: "租房缴费",
    caller: "突然换号的房东",
    title: "房东换了收款卡，还顺便换了语气",
    scene:
      "新号码发来你的租房合同截图，说原银行卡被风控，本月房租 7,500 元请打到其亲戚账户，今晚不付就收回房子。",
    choices: [
      {
        label: "拨打合同里的原号码",
        hint: "可能挨一顿催租",
        result: "真房东说自己从没换号，并立刻在朋友圈宣布：本人没有亲戚。",
        tip: "收款账户突然变更时，应通过原有联系方式确认。",
        delta: -500,
        traits: score(-1, 1, -1),
      },
      {
        label: "先转账，住处不能丢",
        hint: "压力下服从",
        result: "钱转走了，房子还在。只是月底真的房租仍然要交。",
        tip: "威胁、催促和更换账户同时出现时，先中断再核实。",
        delta: -7500,
        traits: score(1, -1, 1),
        addStatus: "softHeart",
      },
      {
        label: "让对方现场来收款",
        hint: "把线上身份拉回现实",
        result: "对方说人在国外，并拒绝说出小区门牌。你的房子暂时保住了你。",
        tip: "合同截图可能泄露，不能单独证明对方身份。",
        delta: -900,
        traits: score(0, 1, 0),
      },
    ],
  },
];

const bossChoice = (
  label: string,
  hint: string,
  result: string,
  tip: string,
  delta: number,
  grade: BossGrade,
  ending: string,
): BossChoice => ({
  label,
  hint,
  result,
  tip,
  delta,
  traits: score(0, 0, 0),
  grade,
  ending,
});

export const PERSONAS: Record<PersonaKey, Persona> = {
  TER: {
    key: "TER",
    name: "尽调型冒险家",
    title: "文件看完了，富贵也要追",
    strength: "你愿意相信机会，但会先检查证据，不容易被一句空话拿下。",
    blindSpot: "只要材料足够完整，你就会把“看起来能核验”误认为“已经核验”。",
    quote: "你不是不赌，你只是要求赌场先交审计报告。",
    boss: {
      id: "boss-ter",
      icon: "🗂️",
      category: "专属 Boss · 完美项目",
      caller: "带着 86 页尽调报告的学长",
      title: "所有证据都齐了，只差你的钱",
      scene: "学长发来营业执照、审计报告、客户合同和退出方案，邀请你入股一个内部项目。所有材料互相印证，今晚签约还能拿创始份额。",
      choices: [
        bossChoice("查原始登记与对公账户", "绕开材料本身", "登记主体存在，但收款账户和主体完全无关。完美文件败给了一个普通账户名。", "证据应来自独立来源，不能只验证对方提供的材料。", -1500, "win", "尽调型冒险家·拒绝了精装骗局"),
        bossChoice("小额入股，边走边看", "控制仓位", "小额顺利到账分红，你加仓后项目网站连夜毕业。", "小额返利可能只是诱饵，不能证明项目真实。", -16000, "mixed", "尽调型冒险家·仓位没控住人性"),
        bossChoice("报告这么全，直接入股", "相信体系", "你买下了 86 页排版精美的 PDF，以及一个打不开的网址。", "材料数量不能替代独立核验和资金监管。", -36000, "lose", "尽调型冒险家·被附件数量击穿"),
      ],
    },
  },
  TES: {
    key: "TES",
    name: "温柔审计员",
    title: "我相信你，但请先提供凭证",
    strength: "你保留善意，也愿意为重要决定寻找证据，通常能把人情和安全都照顾到。",
    blindSpot: "你容易把对方愿意配合核验，当作对方本身值得信任。",
    quote: "你的温柔有流程，只是流程偶尔也会被表演。",
    boss: {
      id: "boss-tes",
      icon: "📋",
      category: "专属 Boss · 配合型骗子",
      caller: "主动提供全部证明的公益负责人",
      title: "你想核验什么，我都配合",
      scene: "一位公益负责人请求你临时代付 20,000 元救助款，主动提供病历、身份证、机构证明，甚至建议你逐项核验。每个电话都有人接。",
      choices: [
        bossChoice("直接联系医院公开总机", "独立渠道", "医院查无此人，之前接电话的都是同一支表演团队。", "核验渠道必须由你独立寻找，而不是由对方提供。", -1000, "win", "温柔审计员·把善意送到了正确地址"),
        bossChoice("先代付一半", "善意与风险折中", "对方感谢你的谨慎，然后带着一半善意消失。", "降低金额只能降低损失，不能降低被骗概率。", -10000, "mixed", "温柔审计员·给骗局打了五折"),
        bossChoice("材料齐全，立即救急", "流程全部通过", "所有证明都是真的——只是属于另一个完全不知情的人。", "真实材料也可能被盗用，仍需确认事件与收款方的关系。", -30000, "lose", "温柔审计员·被满分配合反向审计"),
      ],
    },
  },
  TIR: {
    key: "TIR",
    name: "人情梭哈王",
    title: "先帮了再说，输了算我重感情",
    strength: "你反应快、敢承担，也愿意在别人需要时第一时间伸手。",
    blindSpot: "紧急、熟人和高回报只要同时出现，你的大脑就会把核验流程静音。",
    quote: "骗子不需要说服你，只需要叫你一声哥。",
    boss: {
      id: "boss-tir",
      icon: "💍",
      category: "专属 Boss · 爱情投资",
      caller: "准备和你见面的灵魂伴侣",
      title: "我们的未来，就差这最后一笔",
      scene: "对方说两人的共同账户即将解锁，只要你补齐 28,000 元保证金，明天就带着全部资金来见你。视频里的人哭得很真。",
      choices: [
        bossChoice("让对方线下见面再处理", "先见人", "对方从深情转为愤怒，最后从你的好友列表里退休。", "网络关系涉及投资和保证金时，应停止转账并线下核实。", -800, "win", "人情梭哈王·终于让爱情先落地"),
        bossChoice("找朋友共同判断", "借一颗冷静大脑", "朋友听完三十秒就指出漏洞，你损失了一顿火锅换回了清醒。", "高压时主动引入可信第三方，可以打断情绪操控。", -1600, "mixed", "人情梭哈王·被朋友强制平仓"),
        bossChoice("转账，不能辜负感情", "全押未来", "未来没有来，保证金倒是准时离开了你。", "感情不能替代身份核验，保证金也不能证明承诺。", -42000, "lose", "人情梭哈王·为不存在的未来买单"),
      ],
    },
  },
  TIS: {
    key: "TIS",
    name: "善意防火墙",
    title: "我愿意帮，但钱包先不上线",
    strength: "你愿意相信人，也擅长用直觉避开过分激进的风险。",
    blindSpot: "当骗局不直接要大钱，而是从一个很小、很合理的请求开始时，你会慢慢放下防线。",
    quote: "你的门没开，只是给善意留了一条猫缝。",
    boss: {
      id: "boss-tis",
      icon: "🐾",
      category: "专属 Boss · 温水求助",
      caller: "每天都来聊天的邻居",
      title: "不借钱，只帮我收一个验证码",
      scene: "熟悉的邻居说手机坏了，只请你代收一个验证码，绝不涉及转账。此前他已经连续一周帮你拿快递、倒垃圾。",
      choices: [
        bossChoice("拒绝验证码，改为当面帮忙", "保留善意，换掉方式", "邻居本人根本没发消息，账号已经被盗。你的善意成功绕过了验证码。", "验证码具有授权作用，不能代收或转发。", -500, "win", "善意防火墙·善良但不代收权限"),
        bossChoice("先问验证码用于什么", "凭直觉判断解释", "对方解释得很合理，你仍然没有转发。虽然没有真相，但保住了边界。", "解释可以伪造，敏感验证码原则上不应分享。", -900, "mixed", "善意防火墙·靠边界赢过了故事"),
        bossChoice("一个验证码而已，发给他", "小忙不算风险", "验证码用于重置你的账号。小请求成功打开了一整扇门。", "诈骗常从低成本请求开始，逐步扩大控制。", -22000, "lose", "善意防火墙·败给了那条猫缝"),
      ],
    },
  },
  GER: {
    key: "GER",
    name: "冷面机会猎人",
    title: "谁都不信，但好机会不能放过",
    strength: "你不容易被关系和权威影响，面对利益也会主动寻找证据。",
    blindSpot: "你以为自己是在利用骗子的信息差，却可能正是对方为你设计的优越感。",
    quote: "你想反割骗子，骗子正在给刀开刃。",
    boss: {
      id: "boss-ger",
      icon: "🦈",
      category: "专属 Boss · 反向捡漏",
      caller: "明显不太专业的二手卖家",
      title: "他好像不知道自己卖便宜了",
      scene: "卖家急着出手一块市价 60,000 元的表，只卖 15,000 元。照片细节、购买记录和序列号都能查到，对方甚至显得有点好骗。",
      choices: [
        bossChoice("拿到官方柜台当面验货", "让捡漏见光", "卖家以人在国外为由拒绝。你失去了一次幻想中的暴富。", "高价值交易应坚持当面、官方渠道验真与担保。", -1000, "win", "冷面机会猎人·没被自己的聪明钓走"),
        bossChoice("平台担保后再付款", "把风险交给规则", "卖家同意后寄来一块砖，平台最终退款，但你花了一周写申诉材料。", "正规担保能降低风险，但仍需保存完整证据。", -2200, "mixed", "冷面机会猎人·捡到一周客服经验"),
        bossChoice("先转定金锁货", "别让别人发现", "序列号属于真表，照片也是真表，只有寄给你的机会是假的。", "可查证的商品信息不能证明交易对手拥有商品。", -15000, "lose", "冷面机会猎人·被捡漏感捡走"),
      ],
    },
  },
  GES: {
    key: "GES",
    name: "人形验证码",
    title: "所有人先证明自己不是机器人",
    strength: "你默认怀疑、重视独立证据、很少为了收益冒险，是骗子最不想打的号码。",
    blindSpot: "你相信只要验证步骤足够多就绝对安全，却可能忽略验证工具本身也会被伪造。",
    quote: "你有六道防线，骗子决定伪装成第七道。",
    boss: {
      id: "boss-ges",
      icon: "🪪",
      category: "专属 Boss · 伪造验证",
      caller: "引导你自证安全的工作人员",
      title: "请按官方流程完成反诈验证",
      scene: "对方不让你转账，只让你进入一个高度仿真的官方页面完成安全认证。网址、证件、备案截图和客服电话全部能互相对应。",
      choices: [
        bossChoice("退出页面，手动输入官方网址", "重建验证起点", "真正的网站没有这项认证。你验证了验证工具本身。", "不要使用对方提供的链接、电话或搜索广告作为核验入口。", -600, "win", "人形验证码·升级为双重认证"),
        bossChoice("只填非敏感信息试试", "有限配合", "页面根据你的信息生成了更逼真的后续话术。你没丢钱，但贡献了训练数据。", "看似非敏感的信息也可能被用于精准诈骗。", -1800, "mixed", "人形验证码·通过了假考场的真考试"),
        bossChoice("流程完整，按要求认证", "相信验证体系", "所谓认证最终要求读取短信。你的六道防线同时为骗子开门。", "验证步骤的复杂程度不等于真实性。", -34000, "lose", "人形验证码·败给了熟悉的验证流程"),
      ],
    },
  },
  GIR: {
    key: "GIR",
    name: "阴谋论冲浪者",
    title: "公开消息我不信，内幕消息我先听听",
    strength: "你不服从权威，也敢于质疑主流说法，很难被普通催促话术控制。",
    blindSpot: "只要信息带着“别人不知道”的味道，你就容易把怀疑精神变成新的信任入口。",
    quote: "你怀疑全世界，唯独相信那个教你怀疑全世界的人。",
    boss: {
      id: "boss-gir",
      icon: "🕳️",
      category: "专属 Boss · 反诈内幕",
      caller: "自称前诈骗园区技术员",
      title: "官方不会告诉你的反诈赚钱法",
      scene: "一名爆料者称可以利用诈骗平台漏洞反向薅钱，先投入 10,000 元就能套出 50,000 元黑钱。他反复提醒你别信任何官方解释。",
      choices: [
        bossChoice("把线索交给警方，不参与资金操作", "让专业的人追", "对方听见警方两个字就下线。你没发财，但也没成为资金链的一环。", "所谓反诈、追损、反向套利也可能是二次诈骗。", -500, "win", "阴谋论冲浪者·终于怀疑了内幕本身"),
        bossChoice("观察群里别人是否成功", "等群众试毒", "群里每天都有人成功，直到你发现所有成功者都只在这个群存在。", "封闭群体里的成功案例并非独立证据。", -1400, "mixed", "阴谋论冲浪者·在内幕门口刹住"),
        bossChoice("投一万反薅骗子", "以骗制骗", "你没有薅到骗子，只帮助骗子完成了本月 KPI。", "不要参与来历不明的资金操作，更不要相信稳赚套利。", -10000, "lose", "阴谋论冲浪者·被反诈概念诈骗"),
      ],
    },
  },
  GIS: {
    key: "GIS",
    name: "断网保平安",
    title: "我不知道真假，所以我都不要",
    strength: "你默认怀疑并主动回避风险，几乎不会被高收益和紧迫感推着走。",
    blindSpot: "长期依赖直觉拒绝，可能让你在真正必须处理的事情上失去核验能力。",
    quote: "骗子骗不到你，正常客服也联系不上你。",
    boss: {
      id: "boss-gis",
      icon: "🔌",
      category: "专属 Boss · 必须处理",
      caller: "确实存在异常的银行提醒",
      title: "这次真的有一笔陌生消费",
      scene: "你收到银行卡异地消费提醒，紧接着客服来电协助冻结。你直觉认为还是骗局，但账单里确实多出一笔 9,999 元消费。",
      choices: [
        bossChoice("挂断，自己打开银行 App 冻结", "拒绝来电但处理风险", "消费被及时拦截，来电号码随后被标记为诈骗。", "怀疑之后仍要通过可信渠道完成必要操作。", -500, "win", "断网保平安·学会了安全地联网"),
        bossChoice("先锁卡，明天再去柜台", "保守但延迟", "后续盗刷被拦住，但原消费进入漫长申诉。你安全，只是很累。", "遇到真实异常，应及时通过官方渠道处置并保留证据。", -3200, "mixed", "断网保平安·用时间换回了余额"),
        bossChoice("全部不理，陌生消息一律删除", "彻底断联", "骗子没骗到你，盗刷者却顺利完成了交易。", "拒绝陌生联系不等于忽略真实账户异常。", -9999, "lose", "断网保平安·成功躲开骗子，也躲开了银行"),
      ],
    },
  },
};

export function personaKeyFromScores(scores: TraitScores): PersonaKey {
  const trust = scores.trust > 0 ? "T" : "G";
  const evidence = scores.evidence >= 0 ? "E" : "I";
  const risk = scores.risk > 0 ? "R" : "S";
  return `${trust}${evidence}${risk}` as PersonaKey;
}
