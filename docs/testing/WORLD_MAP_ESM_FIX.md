# WorldMap Node.js 22 ESM 修复

## 范围与验收

修复原生 ESM 加载地图时缺失 `ComposableMap` 命名导出的错误；保留 `WorldMap`、
`WorldMapProps`、数据着色、提示和缩放参数。日志中的 `WorldMap.mjs` 是部署产物，
当前仓库源文件为 `src/components/metrics/WorldMap.tsx` 和 `WorldMapChart.tsx`。

## 根因与方案

实际安装版本为 `react-simple-maps@5.0.5`，不是 v2/v3。npm 中 v2.3.0/v3.0.0
使用 `main: dist/index.js` 和 `module: dist/index.es.js`；v5.0.5 则通过条件
`exports.import` 指向 `dist/index.es.js`，但未声明 `type: module`。
Node.js 22 默认可以检测 ESM 语法，但关闭模块检测时，该 `.js` 入口会被按 CJS 处理。
使用原入口及 `--no-experimental-detect-module --no-experimental-require-module`
在 Node.js 22.24.0 复现了 `Named export 'ComposableMap' not found`。
这与生产日志的模块格式冲突一致；未读取 Vercel 内部加载器，无法断言它使用了相同开关。

`patches/react-simple-maps@5.0.5.patch` 为根入口、`core`、`zoom` 增加内容相同的
`.mjs` 入口，更新 `module` / `exports.import`，并在仅包含 ESM 的 `dist/shared`
目录明确声明模块类型。原有 CJS 入口和类型入口保持不变。无需把根包改成
`type: module`，避免破坏其 `.cjs.js` 入口；应用本身继续使用 `type: module`。

依赖精确固定为 `5.0.5`，通过 pnpm 的 `patchedDependencies` 及锁文件哈希应用补丁。
保留现有 Next `transpilePackages` 和 d3 v3 overrides。四个地图组件可以继续使用
命名导入；移除原有 `ssr: false` 包装，恢复 SSR。没有降级依赖或修改地图业务逻辑。

## 验证记录

环境：Windows，Node.js 22.24.0，pnpm 12.3.4。

- `pnpm install --frozen-lockfile`：通过。
- `pnpm test:world-map`：3/3 通过，关闭模块检测后验证 ESM 三入口、CJS 三入口及
  SVG SSR（Mercator 投影、zoom 0.8）。测试文件为 `tests/ssr/world-map.test.mjs`。
- 修改文件的 Biome 检查：通过；仓库已有 schema 版本与弃用配置提示。
- `pnpm build:packages`：通过。
- `next build --turbo`：通过；项目现有配置跳过 TypeScript 类型检查，不代表全量类型检查通过。
- 对构建产物使用 Node.js 22 和 `--no-experimental-detect-module` 启动 `next start`：
  `GET /`、`GET /login`、`GET /datamaps.world.json` 均为 **200**。
- 本地启动使用临时随机 `APP_SECRET` 和本地占位数据库 URL；没有执行数据库迁移、
  连接生产数据库或验证登录后的真实分析数据。
- 独立代码审查：无 Blocker、Critical、Major；独立在 Node.js 20.19.4 运行回归测试也通过。
- 独立浏览器回归：Node.js 22.24.0 + 系统 Edge 133，esbuild 打包补丁后的地图库，
  使用仓库真实地图数据生成 177 个 SVG 路径；USA 悬停事件通过；滚轮缩放从 0.8
  变为 1.49285，控制台及页面错误为零。临时 HTTP 服务已关闭。
  此项使用独立地图库测试页，未覆盖鉴权 dashboard、真实指标着色和主题切换。

## 发布与回滚

本次未推送或部署。修复前实测 `https://umami-smoky-nine.vercel.app/` 和
`https://signalpulse.kitovia.com/` 均返回 **500**。本地 200 不等同于生产验收。
按项目发布门禁，需要负责人批准后部署，再检查线上 `GET /` 和函数日志。
发布时必须同时包含补丁、workspace 配置及锁文件，并使用冻结锁文件安装。
回滚时应整体回退本次修改，避免补丁文件、版本或锁文件哈希不一致。
