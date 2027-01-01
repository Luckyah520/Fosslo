# ![](https://raw.githubusercontent.com/Luckyah520/Fosslo/main/docs/icon.png) Fosslo

[English](../README.md) · **简体中文** · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Русский](README.ru.md) · [Português (Brasil)](README.pt-BR.md) · [Português (Portugal)](README.pt-PT.md) · [Italiano](README.it.md)

**Fosslo 是面向非英语母语者的本地优先 Android GitHub 客户端。**

首页是按兴趣组织的推荐流，像刷短视频一样上下滑动开源项目。可以点喜欢或不感兴趣，让后续推荐越来越贴合自己的兴趣。也能用自己的话搜索项目，在手机上离线翻译英文 README，并随时对照原文核对专业术语。

**[下载 APK · v0.70.1](https://github.com/Luckyah520/Fosslo/releases/download/v0.70.1/Fosslo-0.70.1.apk)** &nbsp;·&nbsp; [查看全部发布文件](https://github.com/Luckyah520/Fosslo/releases/tag/v0.70.1) &nbsp;·&nbsp; [SHA256SUMS](https://github.com/Luckyah520/Fosslo/releases/download/v0.70.1/SHA256SUMS)

![界面示意 · 第一次逛 GitHub？ 像刷视频一样，上下滑着找项目 · 用自己的话搜 不知道项目名，描述需求就行 · 专为手机设计 左右滑动切榜，点个爱心就能存 · 轻松读英文文档 12 种界面语言 · 9 种离线翻译包](https://raw.githubusercontent.com/Luckyah520/Fosslo/main/docs/preview/zh-CN-mobile.png)

[查看大图](https://github.com/Luckyah520/Fosslo/blob/main/docs/preview/zh-CN-mobile.png) · <sub>界面示意图，排名和星数为示例。</sub>

Android 9 及以上 · ARM64 · 建议更新 Android 系统 WebView

用手机下载安装上面的 APK 即可。只有自己编译时才需要两个 ZIP 压缩包。

**0.70.1** · 修复了搜索框、兴趣侧写和主题选择的读屏语言。手机系统语言不在支持列表时，翻译模式说明会使用英文，原来选好的翻译目标保持不变。

## v0.70.1 有哪些功能

**点个爱心，接着往下看。** 搜索结果、排行榜和项目详情页都能直接加喜欢。在哪儿点，另外两处都会跟着更新，返回列表也不用从头找。喜欢保存在手机上，只有单独操作 GitHub Star 才会改动远端星标。

**发现还没火起来的项目。** 推荐里偶尔会出现星数不高、最近仍在更新的项目。右滑喜欢，左滑标记不感兴趣。想换换口味，可以清除兴趣侧写，喜欢、不感兴趣记录和 GitHub Star 都会保留。

**知道名字就直搜，想看趋势就翻榜。** 可以搜 `Muse`，也可以用 `topic:android language:Kotlin` 筛选。日榜、周榜、月榜、年榜和总榜都能看，刷新失败时会优先展示已有缓存。

**把界面调成自己喜欢的样子。** 支持 12 种界面语言和 5 套预设主题。在自定义工作室里，可以调整壁纸和模糊程度、配色、字体、字号、圆角，以及应用图标的样式和颜色。主题支持导出为 JSON，之后也能重新导入。

## 离线读英文 README

先下载对应的 Bergamot 语言包，就能在手机上把英文简介和 README 译成简体中文、日语、韩语、法语、德语、西班牙语、俄语、葡萄牙语或意大利语。获取新项目和文档仍需联网。使用在线翻译时，待译文本会发给 Google。

想先看摘要，或针对文档追问几句，可以按需下载或导入 Qwen2.5-1.5B-Instruct（Q4_K_M，约 1.12 GB）。模型通过 llama.cpp 在本机运行，安装后会保留你选好的翻译模式。建议预留 1.5 GB 存储空间，运行内存至少 4 GB，6 GB 以上更合适。重要信息请对照原文核实。

## 连接 GitHub

用令牌连接账号后，公开仓库的 Star 会和本机喜欢一起显示。隐藏导入的项目只影响 Fosslo 里的列表。请妥善保管令牌和备份文件。

---

[从源码构建 (EN)](../BUILD.md) · [反馈问题](https://github.com/Luckyah520/Fosslo/issues) · [GPL-3.0](../LICENSE) · [第三方组件](../THIRD_PARTY_NOTICES.md) · [免责声明](../DISCLAIMER.md)

Fosslo 是独立开发的第三方 Android 客户端，与 GitHub、Microsoft、Qwen 和 Mozilla 均无官方隶属关系。
