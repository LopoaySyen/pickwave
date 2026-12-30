<p align="center">
  <a href="https://pickwave.xelope.fun/?lang=zh"><img src="docs/pickwave.svg" width="100%" alt="Pickwave · 同频放映室"></a>
</p>

<h3 align="center">同频放映室 · 群友精选，同频相遇</h3>

<p align="center">
  <strong>简体中文</strong>　·　<a href="README.en.md">English</a>
</p>
<p align="center">
  <a href="https://pickwave.xelope.fun/?lang=zh"><strong>打开放映厅 ↗</strong></a>
  &nbsp; · &nbsp; <a href="https://pickwave.xelope.fun/?lang=zh#square">逛逛广场</a>
  &nbsp; · &nbsp; <a href="#本地运行">本地运行</a>
  &nbsp; · &nbsp; <a href="LICENSE">MITNC-1.1</a>
</p>

> **“这个得留到过年一起看！”**<br>
> 群里发过的链接，过两天就翻不到了。把喜欢的 B 站视频、短片、纪录片或电影放进 Pickwave，等大家聚在一起，就有了一份现成的节目单。

## 今晚看点啥？

**放映厅默认打开私域。** 假如两个群都推荐了同一部短片，它只会出现一次。标记「看过」后，它就会从你的待看单里消失。拿不定主意时，选好时长，点「随机抽一个」。

| 想做什么 | 去哪里 |
| --- | --- |
| 和朋友一起攒节目单 | 在 **我的群组** 建群，发出 8 位邀请码或邀请链接。已有邀请码就直接加入。 |
| 分享一条有趣的内容 | 点 **推荐节目**，粘贴链接、分享文案或 BV 号，也可以手填。默认同步到所有群组，包括以后加入的群。 |
| 只发给几个群 | 添加时选 **指定群组**。发布后也能在 **节目管理 → 我推荐的** 里修改分享范围或撤回。 |
| 看看大家都喜欢什么 | 切到 **广场**，无需登录就能浏览公约数节目单。每人对同一节目只计一票。 |

## 本地运行

先安装 [Node.js](https://nodejs.org/)（推荐 24，最低 22.13）。下载并解压源码，或克隆仓库。Windows、macOS 和 Linux 都在项目根目录执行以下两条命令。

```sh
npm ci
npm start
```

打开 **[127.0.0.1:5173](http://127.0.0.1:5173/)**。首次启动会自动构建并初始化本地数据库。按 `Ctrl+C` 停止，下次直接运行 `npm start`。

本地数据与线上站点相互独立。想试试两个人互相推荐，可以用普通窗口和无痕窗口分别注册。想让异地的朋友一起用，请访问同一个在线站点。

## 常见问题

<details>
<summary><strong>谁能看到我推荐的内容？</strong></summary>

- **群内**会显示推荐人的昵称、推荐语和群内链接。选「所有群组」会持续同步。选「指定群组」再全选，只会发给当前这些群。
- **广场**汇总所有推荐，即使没有勾选任何群组也会计票。公开榜不显示推荐人和群名。新推荐默认匿名展示推荐语，原视频链接是否公开可单独设置。请避免在公开推荐语中写入个人信息。
- **想看和看过**仅自己可见，都不会增加票数。复制或下载节目单时会排除推荐语和群内私密链接。

</details>

<details>
<summary><strong>公约数节目单是怎么生成的？</strong></summary>

新站点的榜单为空。内置节目库用于搜索和填写，只有用户推荐的条目才会上榜。默认按独立推荐人数排序，选择「全员推荐」可查看所有参与推荐的人都选过的内容。最后一人撤回后，节目会从榜单移除。

私域只汇总你所选群组的推荐，优先展示更多群组共同推荐的节目，再按推荐人数和时间排序。

</details>

<details>
<summary><strong>群主和管理员分别能做什么？</strong></summary>

群主和管理员都能改群名、调整人数上限、更新邀请码、暂停入群或移出普通成员。群主可以任免任意数量的管理员、移出管理员、转让群主或解散群组。转让后，原群主保留管理员身份。

</details>

<details>
<summary><strong>怎样切换语言、备份数据或自行部署？</strong></summary>

点击页顶的 **EN / 中文** 切换语言，浏览器会记住选择。也可以直达[中文](https://pickwave.xelope.fun/?lang=zh)或[英文](https://pickwave.xelope.fun/?lang=en)页面。群名和用户填写的内容保留原文。

修改源码后，先停止服务，执行 `npm run build`，再运行 `npm start`。备份本地数据时，请先停服，再复制整个 `.wrangler/state/` 目录。

项目使用 React、Vinext、Cloudflare Workers 和 D1。自行部署时，给 Worker 绑定名为 `DB` 的 D1 数据库，并按编号顺序应用 [drizzle](drizzle/) 中尚未执行的 SQL 文件。公开仓库不含线上数据和托管凭据。

[界面](components/cinema/) · [群组和推荐](lib/club-server.ts) · [节目单汇总](lib/shows.ts) · [视频识别](lib/video-server.ts) · [数据表](db/schema.ts)

</details>

## 源码与许可

© 2026 [LopoaySyen](https://github.com/LopoaySyen) · [MIT + No Capture 1.1](LICENSE) · `LicenseRef-MITNC-1.1`

源码公开，许可第 2 条对适用主体有限制。复制和分发时请保留版权声明、许可全文、SPDX 标识及相关署名。第三方内容和用户提交的内容归各自权利人所有。详见[素材与署名](ASSETS.md)和[许可说明](https://github.com/the-shop/mitnc/tree/v1.1)。
