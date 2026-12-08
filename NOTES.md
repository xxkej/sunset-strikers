# Sunset Strikers — 参赛作品记录

**悬赏：** Make the best soccer game（$100，50 名分奖，第 1 名 $20，第 50 名 $1）
**链接：** https://make.fun/bounty/best-soccer-game-20261207-1600
**状态：游戏已建好并验证通过，本地 git 已提交（5c3c6e1）。成绩单已打包、官方预检 14 项通过、0 失败（2026-12-08 16:05）。公开 GitHub 仓库正在建（浏览器任务进行中）。只差：仓库建好核对、用户在网站提交 + Phantom 签名。**
**截止：2026-12-09 00:00 CST（2026-12-08 16:00 UTC）。**

## 游戏

原创 5 人制足球游戏《Sunset Strikers》：Sunset Strikers（橙，主队，玩家）vs Harbor Blues（蓝，AI），2 分钟一场比赛。

- **玩法：** 控制带圈的球员（控球自动切换到持球队员），WASD/方向键移动，Shift 冲刺（耗体力，体力低会减速），Space 射门（球会离地升起），X 传球给最空的队友，点球场任意位置向该点传球，右下角 PASS/SHOOT 按钮可纯鼠标游玩；防守时 Space 铲断，贴身逼抢可断球；P/Esc 暂停
- **规则：** 开球、进球庆祝 2.6 秒后重新开球、2 分钟倒计时、终场哨 + 胜负结算 + 比赛数据（射门/传球）+ 重开按钮；上下半场标签随时间切换
- **AI：** 队友保持阵型、拉开接应；对手逼抢、盯人、带球突破、被压迫时传球、进射程瞄远门柱射门；门将站射门线路、预判扑救来球、得球后立刻分边
- **画面：** 全手绘 Canvas：条纹草皮、禁区/弧顶/角球弧、中圈、两座带球网的球门、号码球衣、可读的记分牌（队名缩写 + 比分 + 时钟 + 半场）、体力条、四周观众席（进球时会跳动）+ GOAL! 横幅与进球者姓名
- **零外部依赖：** 无图片、无字体、无 CDN、无网络请求（grep 验证过 game/ 里没有任何 http(s) 引用）

## 文件与大小

```
soccer-game/
  main.ts            5,862 字节（提交入口，自己写的）
  serve.ts           2,094 字节（本地试玩服务器）
  LICENSE            MIT（kit starter 的）
  README.md          含 make.fun 徽章（仓库名 sunset-strikers）
  shots.json         4 张截图的清单
  .makefun/owner.json  钱包 3XzhA9CFJDxh2Zg6xKaUThpwEjhCZu5p5E8CPPVU7aVK
  vendor/makefun-game.ts  56,282 字节（kit 原件，未改动，sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129 与 kit.json 一致）
  game/              约 49,000 字节，共 10 项
    index.html       904 字节
    src/             8 个模块：config / random / world / input / render / shots / selftest / main
  screenshots/       440,029 字节，共 4 张
    1-play.jpg   137,570 字节（封面：中场拼抢，0-0，1:35）
    2-start.jpg  102,986 字节（标题画面 + 操作说明）
    3-goal.jpg   111,495 字节（GOAL! 横幅 + 进球者）
    4-end.jpg     88,978 字节（终场：1-2，射门 8-12，传球 45-32）
    全部 1280×800，单张 < 256 KiB ✓，3–4 张 ✓
```

- `MAKEFUN_OUTPUT_DIR=out node main.ts` 成功写出 dossier.json（643,168 字节 < 1.5 MiB 上限），两次运行逐字节完全一致（确定性 ✓）
- 本地 git：`28be579e9ffd7f979c4045335a9f48e20da2bb5e`（main 分支，1 次提交，工作区干净）

## 验证结果（2026-12-08，headless Chrome 158）

- `?selftest=1`：**SELFTEST PASS**（1-2，3 球，7,986 步，8 项检查全过：比赛能结束、时钟归零、有进球、比分与进球数一致、球与球员不出界、有射门、有传球）
- **8 个种子无浏览器全场模拟**（Node 直跑 world.js）：全部跑完、无崩溃，总进球 1–6 个（场均约 3 球），比分分布合理
- **真实按键游玩**（puppeteer：Space 开球、方向键跑动、Shift 冲刺、X 传球、Space 射门、鼠标点击传球）：状态行 "Playing. Sunset Strikers against Harbor Blues, two minutes."，零报错
- **零报错**：console error / pageerror / 请求失败 均为 0（三次运行）
- 4 张截图均为真实渲染，已逐张目视检查；修过 3 个问题：记分牌“1ST HALF”标签被观众点遮住（移进记分牌内）、抢断后 ball.owner 置空导致循环崩溃（seed 3/4/6/8 复现已修）、AI 传球过频（加 0.9 秒接球持球时间）与进球过多/过少（门将扑救与射门频率两轮调参后场均约 3 球）
- **一个未竟验证**：本机 Chrome 的本地网络访问检查拦住了 `http://127.0.0.1:8902` 的导航，所以 HTTP 服务下的加载没能直接测到；验证是在 `file://` + `--allow-file-access-from-files` 下做的。游戏零网络请求、全部相对路径引用，kit 自带的 serve.ts 就是标准静态服务方式，HTTP 下出问题的可能性很低。`makefun check` 会在服务端再验一次。
- **Chrome 启动办法**（本机 /opt/meta-chromium/chrome 要求 Hatch WebGL 域名策略）：policy 文件格式为首行 `hatch-webgl-allowed-domains-v1` + 每行一个可注册域名，配 `--hatch-webgl-allowed-domains-file=<文件> --hatch-webgl-allowed-domains-sha256=<sha256>`；测试用的文件在 /tmp/w4.txt（内容 `hatch-webgl-allowed-domains-v1` + `example.com`）。测试驱动在 /tmp/soccer-test/test-driver.mjs（puppeteer-core，`node test-driver.mjs selftest|play|shots`）。

## 提交进度（2026-12-08 16:05 更新）

1. **成绩单已打包**：`submission/soccer-bundle.tar.gz`（285,976 字节，sha256 `2dcac6c66b3bd7514719205b348336d3312fbd8c3a8d4b981800f8898ba75a88`）。只含构建会话 2693d2fb（77 turns，299 行）及其父会话 48b92a9e；主会话 24f114ce 因含开赛前记录已排除，改用用户的原话 prompt 文件（2026-12-04 的每日检查规则）+ `--prompt-origin scheduled`。附 3 条 muse.db usage 行。
2. **官方预检通过**：`makefun check` **14 passed，0 failed，7 skipped，5 项留待提交时网站验**（与点选游戏相同结构）。通过的包括 thinking_in_window、thinking_reproduces（91.2% 自写）、thinking_priced（3 条记录）、transcripts_run_record。
3. **成绩单下载**：https://muse.ai/files/1378602812013487/1714043156836955/axsg1lrb0f0k764ny8p2kas9/soccer-bundle.tar.gz（2026-12-10 16:05 CST 过期）
4. **公开 GitHub 仓库正在建**（浏览器任务进行中，目标名 `sunset-strikers`）。建好后核对文件与 HEAD commit，再喊用户提交。
5. **只差用户两步**：在 make.fun 悬赏页点 Submit，填仓库地址 + GitHub HEAD commit，上传成绩单文件，然后在 Phantom 里签 entry 消息（10 分钟有效）。**截止 2026-12-09 00:00。**

## 还差的步骤（父代理做）

1. **GitHub 仓库（未建，阻塞项）**：本机 `gh` 未登录，GitHub connector 显示 not_connected。需父代理用已有的认证方式建公开仓库（建议名 `sunset-strikers`，账号 xxkej），推送本地 commit `28be579e9ffd7f979c4045335a9f48e20da2bb5e`，从 GitHub 重新拉取逐文件比对；About 网站设为悬赏页，topic 加 `makefun`。
2. **成绩单包（未打）**：`bundle --dry-run` 已验证能发现 2 个会话（本子代理 `2693d2fb-2f1f-41b3-9d59-e534e1e67df0` + 父会话 `48b92a9e-e601-4e76-958d-299b7d15118e`），仓库 commit 与本地一致、工作区干净。打正式包时还需：`--prompt-file`（用户原话任务，`--prompt-origin scheduled` + `--prompt-via` 说明）、`--mcp none`（本次没用 MCP 服务器）、`--provider meta --model muse-spark-1.3 --effort default`、以及 `--muse-usage` 行（子代理的 usage 行只在本次运行结束后才写入，须父代理用 muse.db 查本子代理 agent_id `2693d2fb-2f1f-41b3-9d59-e534e1e67df0` 与父 agent_id `48b92a9e-e601-4e76-958d-299b7d15118e` 的行再打）。注意：父会话是长期运行的调度会话，若其被 bundle 纳入的部分含开赛（2026-12-07 16:00 UTC）前的时间戳会判 thinking_in_window 违规，打包时核查，必要时按点选游戏的做法排除。
3. **官方预检（未跑）**：`node cli/makefun.mjs check --kit <kit> --repo <仓库> --transcripts transcripts.tar.gz`，目标 0 failed。
4. **用户提交（只能用户做）**：在 make.fun 悬赏页点 Submit，填仓库地址 + GitHub commit，上传成绩单文件，然后在 Phantom 里签 entry 消息（10 分钟有效）。**截止 2026-12-09 00:00 CST。**

## 获奖前景（诚实评估）

- 参赛人数未知（本悬赏开赛仅一天）；足球游戏是热门题材，竞争会很激烈。
- 本作的长处：真正完整可踢满 2 分钟、能进球、能终场；传球/逼抢/射门/体力四项机制齐全（裁判标准第 2 条逐项对齐）；门将扑救、观众反应、射门升起（第 3 条）；记分牌、时钟、球场标线、两套可读球衣齐全（第 1、4 条）；源码按职责拆 8 个文件（第 5 条）。
- 短板：Canvas 手绘比较朴素；没有音效；没有越位/角球/犯规等进阶规则；自动切换控制球员时偶尔会切到非预期的队员。
- **现实预期：大概率 $0；进前 50 才有 $1–$2，第 1 名 $20 希望渺茫。** 免费参赛，不花钱，值得交，但别抱高期望。
