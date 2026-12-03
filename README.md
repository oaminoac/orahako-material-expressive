# Orahako Material 3 Expressive

酸橙盒的社区 API v1 插件。提供 Material 3 Expressive 主题、界面外壳、分组列表、弹簧动效和交互实验室，不是宿主 APK。

## 安装

1. 从 [Releases](https://github.com/oaminoac/orahako-material-expressive/releases) 下载 `community.material-expressive-*.zip`，不要解压。
2. 在酸橙盒 `0.15.0-canary.9` 或兼容的新版里，打开 **我的 → 插件 → 已安装 → 安装 ZIP**。
3. 首次导入时，如果仍在用默认外壳或默认主题，插件会自动启用对应的 Expressive 外观。可以在 **设置 → 插件设置 → Material 3 Expressive 工作室** 调整，手动切回默认后不会在下次启动时被改回去。

如果已侧载旧版 `orahako.material-expressive`，先在插件管理中停用旧版，再导入社区版。两者会注册同一个实验室路由；社区版使用新 ID，不会覆盖旧包或自动迁移旧版偏好。

GitHub Release 和插件市场分发的是同一个 `community.material-expressive` ZIP；都不会替换宿主 APK。原生触觉仅使用酸橙盒官方 `native.haptics@1` 接口，强度由 Android 控制。Web 或缺少该接口的旧 APK 仍可使用完整外观和动效，并查看触觉示例。主题继续支持预设和自定义种子色。

## 开发

使用 Node.js 24+ 和 pnpm 12：

```sh
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm test
pnpm run pack:plugin
```

打包会在仓库根目录生成以插件 ID 和版本命名的 ZIP。触觉通过公开 npm SDK `0.1.6` 接入宿主 `ctx.haptics` 与官方 `native.haptics@1` 接口，无需自制 APK。

基于 [Orahako](https://github.com/Youwenqwq/orahako) 的公开插件 SDK。源码按 [GPL-3.0-only](LICENSE) 分发。
