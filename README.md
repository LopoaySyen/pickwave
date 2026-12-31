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

> **“早知道就留到过年再看了！”**<br>
> 你刚看完的宝藏视频，群友可能还没刷到。把大家的“后悔”汇集起来，就有了一份<del>臭味相投的</del>节目单。

<p align="center">
  <a href="https://pickwave.xelope.fun/?lang=zh"><img src="docs/feed-zh.jpg" width="100%" alt="放映厅私域汇总三个群的推荐。海边慢车被两个群推荐，只出现一次。已看过的节目自动跳过。"></a>
  <br><sub>放映厅 · 私域　／　以下界面均使用演示数据</sub>
</p>

<h2 align="center">三个群的推荐，今晚先看哪个？</h2>

打开 **私域**，各群推荐就排在一起了。比如《坐上开往海边的慢车》，两个群里有三个人推荐，你只会看到一张卡片。点进去，还能读到每个人的推荐语。

私域默认开启 **隐藏已看**。想重温某条推荐，关掉开关就能找到它。整份片单都看完时，也可以直接点 **显示已看**。私域和广场会在当前浏览器中分别记住你的选择。

只剩一刻钟？选「自媒体」和「15 分钟内」，按「推荐最多」排一排。还拿不定主意，就点 **随机抽一个**。想换一条？点 **再抽一个**，骰子转一圈，卡片轻轻一晃，就换到下一条。

<h2 align="center">好东西，发给懂它的人</h2>

在 [我的群组](https://pickwave.xelope.fun/?lang=zh#groups) 建个群，用 8 位邀请码或邀请链接把朋友拉进来。点 **推荐内容**，粘贴链接或整段分享文案。Pickwave 会识别平台，把短视频、创作视频归到「自媒体」，把电影、剧集、综艺等归到「影视」。信息不全时可以手动修改，没链接也能直接填标题。

<p align="center">
  <img src="docs/pair-zh.jpg" width="100%" alt="编辑推荐群组时可从所有群组改为指定群组。节目管理里可以编辑推荐、整理想看和看过的内容。">
</p>

比如凌晨两点刷到一碗热汤面，你可以只发给「宵夜研究所」。改主意了？去 [节目管理 → 我推荐的](https://pickwave.xelope.fun/?lang=zh#mine)，点群组名称就能重新选。

<h2 align="center">切到广场，看看大家的共同喜好</h2>

**公约数节目单** 按推荐人数排序。同一个人把节目分享到三个群，也只算一票。你能读到大家愿意公开的推荐语，广场上不会显示推荐人的昵称和群名。

<p align="center">
  <a href="https://pickwave.xelope.fun/?lang=zh#square"><img src="docs/public-zh.jpg" width="100%" alt="广场的公约数节目单按独立推荐人数排列，前三名显示匿名推荐语。"></a>
</p>

<p align="center">
  <a href="https://pickwave.xelope.fun/?lang=zh#square"><strong>免登录逛广场 ↗</strong></a>
  &nbsp; · &nbsp; <a href="https://pickwave.xelope.fun/?lang=zh#groups"><strong>和朋友攒一份节目单 ↗</strong></a>
</p>

## 在视频页面直接推荐

[Pickwave 浏览器扩展](https://github.com/LopoaySyen/pickwave-extension) 支持 Chrome 和 Edge。首次使用时填写你的 Pickwave 站点地址，连接后在同一浏览器登录该站点。打开视频，点工具栏里的黑猫，就可以写推荐语、选群组并提交。新推荐默认勾选「我已经看过了」。

<p align="center">
  <a href="https://github.com/LopoaySyen/pickwave-extension"><img src="docs/extension-zh.png" width="100%" alt="扩展的推荐表单和自动标记看过设置，可按播放时长或观看比例记录。"></a>
</p>

在常用的视频网站开启 **自动标记看过** 后，扩展会在浏览器里匹配播放中的内容。只有匹配到已有推荐时才会写入观看记录。未匹配的链接不会上传到 Pickwave。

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
- **广场**汇总所有推荐，即使没有勾选任何群组也会计票。公开榜不显示推荐人和群名。新推荐默认匿名展示推荐语，你可以单独关闭。广场默认提供去掉分享参数的作品链接。没有可公开的观看链接时，点「搜索观看」即可按标题搜索。请避免在公开推荐语中写入个人信息。
- **想看和看过**仅自己可见，都不会增加票数。复制或下载节目单时会排除推荐语和群内私密链接。

</details>

<details>
<summary><strong>公约数节目单是怎么生成的？</strong></summary>

新站点的榜单和搜索结果都为空。广场、搜索结果和标题联想只显示当前有人推荐的内容。默认按独立推荐人数排序，选择「全员推荐」可查看所有参与推荐的人都选过的内容。最后一人撤回推荐后，节目会从榜单和搜索结果中移除，个人的「想看」和「看过」记录会保留。

私域只汇总你所选群组的推荐，默认按推荐人数排序。人数相同时，更多群组推荐的节目优先。两项都相同时，最近有人推荐的排在前面。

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

[界面](components/cinema/) · [群组和推荐](lib/club-server.ts) · [节目单汇总](lib/shows.ts) · [链接识别](lib/video-server.ts) · [数据表](db/schema.ts)

</details>

## 源码与许可

© 2026 [LopoaySyen](https://github.com/LopoaySyen) · [MIT + No Capture 1.1](LICENSE) · `LicenseRef-MITNC-1.1`

源码公开，许可第 2 条对适用主体有限制。复制和分发时请保留版权声明、许可全文、SPDX 标识及相关署名。第三方内容和用户提交的内容归各自权利人所有。详见[素材与署名](ASSETS.md)和[许可说明](https://github.com/the-shop/mitnc/tree/v1.1)。
