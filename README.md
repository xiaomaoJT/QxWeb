# XiaoMao脚本库（XM脚本库 · 静态页面）

为 [QxScript](https://github.com/xiaomaoJT/QxScript) 仓库制作的静态资源索引页，面向 Quantumult X、Loon、Surge、Stash，支持桌面、平板与手机访问。

## 功能

- **675 条资源**：收录仓库全部资源 —— 重写脚本 560、定时任务 49、分流规则 11、完整配置 17、BoxJS 订阅 3、文档教程 15、辅助工具 20
- **搜索 / 分组筛选**：一级按资源大类（脚本 / 自动任务 / 分流 / 配置 / 订阅 / 文档 / 工具），二级在脚本类下按功能（去广告 / 会员解锁 / 签到打卡 / 其他脚本）细分
- **四端适配与一键导入**：623 条资源（脚本 / 自动任务 / 10 条分流规则 / 1 条重写规则 / 3 条 BoxJS 订阅）在 Quantumult X 下标注「四端适配」；切换至 Loon / Surge / Stash 后**仅展示该端确有适配的资源**，并隐藏配置 / 文档等无适配分组。卡片显示「<目标应用> 适配」标签，详情弹窗切换为端专属内容：脚本显示 MITM 域名与已转换定时任务；分流显示规则条数、策略与置顶生效说明；重写显示原生重写规则与脚本项数；自动任务合集标注 34 条已重写定时任务；BoxJS 订阅为四端通用 JSON，提供对应端 BoxJS 本体安装方式、订阅地址与持久化配置说明。不再展示 QX 风车路径、`[mitm]` / `[rewrite_local]` 指引或 QX cron；Quantumult X 保持原生全量资源展示，其余三端对转换生成的适配文件提示可能存在兼容差异并引导提交反馈
- **收藏 / 主题 / 详情**：本地收藏、昼夜主题切换、脚本详情弹窗；卡片直接提供「一键导入 / 查看 / 收藏」图标文字三键
- **脚本+任务识别**：仅当脚本同时带有 `[mitm]`/`[rewrite_local]` 重写配置与 cron 定时任务配置时标注「脚本 + 任务」（共 4 个）；仅有 cron 的脚本归入自动任务，详情按「操作指引 → 脚本远程地址 → 定时任务配置」排序，指引按步骤 / 链接 / 提示结构化呈现，链接一键复制
- **命名与归属**：自动任务优先使用配置行 `tag=` 作为名称（如「XiaoMao_Apple验证通道」），并以脚本配置区分自动任务与重写脚本
- **操作指引覆盖**：共 600 条脚本提取到头部使用说明，含纯定时任务脚本（每日早报 / 网站监控 / 订阅提醒 / 兑换码抓取等）；cron 配置只在「定时任务配置」区块展示一次，不与指引重复
- **吸顶工具栏 / 返回顶部**：搜索与分类滚动时悬浮于导航下方，右下角一键回顶
- **品牌与频道**：XiaoMao 骑行动画徽章、XiaoMao 标识、仓库主页与 **XiaoMao 频道**（头部胶囊 + 推广横幅 + 页脚 + 关于弹窗，多处高优先级入口）
- **反馈与社群**：意见反馈表、Telegram 交流群、XiaoMao 机器人（首屏入口 + 页脚 + 关于弹窗）
- **响应式**：桌面三列、平板两列、手机单列；移动端触摸目标 ≥44px，横滑分类、弹窗可滚动

## 品牌链接

| 入口 | 地址 |
| :-- | :-- |
| XiaoMao 频道（重点） | https://t.me/ListenToMao |
| 仓库主页 | https://github.com/xiaomaoJT/QxScript |
| 脚本仓库 | https://github.com/xiaomaoJT/QxScript |
| 意见反馈 | https://docs.google.com/spreadsheets/d/18VmtvHjlbksm3DVZIAJeYAHnj-AnRkK4lLBmTWjTVi8/edit?usp=drive_web&ouid=101726024879927741843 |
| 交流群 | https://t.me/hSuMjrQppKE5MWU9 |
| 机器人 | https://t.me/Xiao_MaoMao_bot |

## 素材

`assets/logo.gif` 由「小帽集团」原始骑行动画 gif 抠除白底生成（透明背景，保留 12 帧动画），用于头部品牌徽章、页脚与关于弹窗。

## 文件

| 文件 | 说明 |
| :-- | :-- |
| `index.html` | 页面结构 |
| `style.css` | 页面样式（含昼夜模式、移动端适配与动效） |
| `app.js` | 交互逻辑（无依赖） |
| `data.js` | 全量资源数据（由 `gen_data.py` 扫描仓库生成，675 条） |
| `adapt_data.js` | 三端适配模块元信息（由 `gen_data.py` 解析 `adapt/{surge,loon,stash}` 并注入 BoxJS 通用订阅生成，623 条 × 3 端；含模块名称、MITM 域名、已转换 cron、脚本项数、分流规则条数与策略、重写规则条数、订阅配置数量与对应端 BoxJS 安装地址） |
| `gen_data.py` | 数据生成脚本：扫描 QxScript 仓库，保留原脚本条目并追加分流 / 配置 / 订阅 / 文档 / 工具等资源；依据 QxScript `adapt/` 目录与 BoxJS 通用订阅写入四端适配标记并生成 `adapt_data.js` |

## 本地预览

```bash
cd /Users/xiaomao/Documents/Projects/QuantumultX/QxWeb
python3 -m http.server 8899
# 浏览器打开 http://127.0.0.1:8899/
```

## 部署

纯静态站点，可直接丢到任意静态托管（GitHub Pages / Cloudflare Pages / 腾讯云COS 等），无需构建。

## 数据更新

在 QxWeb 目录运行 `python3 gen_data.py` 即可重新扫描 QxScript 仓库全量资源并覆盖生成 `data.js` 与 `adapt_data.js`。脚本会从文件头部提取标题与 `@LastMod` / 更新时间，自动排除明文源码、备份、图片与缓存文件，并解析三端适配模块生成端专属元信息。
