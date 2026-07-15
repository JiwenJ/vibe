# 完蛋！我被骗子包围了！

一款复古反诈宣传画风格的 7 日轻肉鸽。玩家带着 ¥100,000 经历 6 个真假难辨的随机事件，再迎战根据前六天行为倾向生成的专属诈骗 Boss，最终获得 8 种反诈人格之一。

![《完蛋！我被骗子包围了！》封面](public/cover.png)

## 核心玩法

- 每局从 12 个事件模板中抽取 6 个普通事件，随后进入 1 个专属 Boss。
- 事件真相、线索与选项顺序均在玩家选择前生成，避免“点击后临时判定”。
- 事件不保证存在唯一正确答案；真假事件、灰区事件和真实经济成本共同构成不确定性。
- 余额只记录真实资金变化，归零后立即结束本局。
- 人格与答对率分离，由“证据倾向、社交求证、继续观察”三条行为轴组合成 8 种结果。
- 隐藏完美条件为：零损失、零误拒真实事件，并成功反杀专属 Boss。

## 技术栈

- Next.js 16 + React 19 + TypeScript
- Vinext + Vite
- Cloudflare Workers 本地运行与构建适配
- Node.js 原生测试器与可复现的批量对局模拟器

游戏本体不依赖数据库、登录服务或运行时大模型，也不需要配置 `.env` 文件。

## 从零复现

### 1. 环境要求

- Node.js `>= 22.13.0`，推荐使用 Node.js 22 LTS
- npm 10 或更高版本
- macOS、Linux 或 Windows WSL
- Chrome、Edge、Firefox 或 Safari 等现代浏览器

确认本机版本：

```bash
node --version
npm --version
```

### 2. 获取代码并安装依赖

```bash
git clone https://github.com/xuyoung050709-web/vibe.git
cd vibe
npm ci
```

建议使用 `npm ci`，它会严格按照仓库中的 `package-lock.json` 安装依赖，便于复现相同环境。

### 3. 启动开发服务器

```bash
npm run dev
```

打开终端显示的地址，通常为 [http://localhost:3000](http://localhost:3000)。修改 `app/` 下的文件后，页面会自动刷新。

如果需要让同一局域网内的其他设备访问：

```bash
npm run dev -- --host 0.0.0.0 --port 3000
```

然后在其他设备打开 `http://<运行机器的局域网 IP>:3000`。

### 4. 构建并运行生产版本

```bash
npm run build
npm run start
```

构建产物位于 `dist/`，该目录由构建命令生成，不提交到 Git。

## 验证复现结果

依次执行：

```bash
npm run lint
npm test
npm run simulate -- --runs 100000 --seed anti-fraud-roguelike-v1 --format text
```

- `npm run lint`：检查 TypeScript、React 与 Next.js 代码规范。
- `npm test`：先执行生产构建，再验证首屏渲染、12 个事件模板、8 种人格、Boss 结果与核心数值约束。
- `npm run simulate`：批量生成对局，检查真实事件、灰区事件、隐藏黄金局和不同策略下的生存分布。

模拟器支持以下参数：

```text
--runs <n>       模拟局数，默认 100000
--seed <value>   随机种子，相同种子会得到相同结果
--format <mode>  both、text 或 json
--json           等价于 --format json
--text           等价于 --format text
```

例如输出可供后续分析的 JSON：

```bash
npm run simulate -- --runs 10000 --seed demo-review --json
```

> 浏览器中的实际游戏使用运行时随机数，因此每局事件和结果可能不同；需要复现统计结果时，请使用模拟器并固定 `--seed`。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动本地开发服务器 |
| `npm run build` | 生成生产构建 |
| `npm run start` | 启动已构建的生产版本 |
| `npm run lint` | 执行代码规范检查 |
| `npm test` | 构建并运行核心自动化测试 |
| `npm run simulate` | 执行批量对局与数值模拟 |

## 目录结构

```text
app/
├── game-data.ts          # 事件池、随机生成、人格与 Boss 数据
├── page.tsx              # 游戏状态流转与主要界面
├── globals.css           # 复古宣传画视觉样式与响应式布局
└── layout.tsx            # 页面元信息与根布局
public/
├── cover.png             # 游戏封面
└── og.png                # 社交分享图
scripts/
└── simulate-game.mjs     # 可固定种子的批量对局模拟器
tests/
└── rendered-html.test.mjs # 首屏、数据完整性与数值约束测试
worker/
└── index.ts              # Cloudflare Worker 入口
```

主要修改入口：

- 调整事件、金额、人格或 Boss：编辑 `app/game-data.ts`。
- 调整流程与结算逻辑：编辑 `app/page.tsx`。
- 调整视觉与移动端布局：编辑 `app/globals.css`。
- 修改机制后，至少运行 `npm test` 和 `npm run simulate`。

## 常见问题

### 启动时报 Node.js 版本错误

升级到 Node.js 22.13.0 或更高版本，删除旧依赖后重新执行 `npm ci`。

### 3000 端口已被占用

指定其他端口：

```bash
npm run dev -- --port 3001
```

### 是否需要 BOS、Cloudflare 或 OpenAI 凭据

本地试玩、构建、测试与模拟均不需要。线上 BOS 上传属于发布流程，相关账号与凭据不会提交到仓库。

## V1 暂不包含

- 合法入账与余额回升机制。
- 同一人格 Boss 的多剧情变体。
- 登录、排行、后台和复杂数据埋点。

test
