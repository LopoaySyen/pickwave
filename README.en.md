<p align="center">
  <a href="https://pickwave.xelope.fun/?lang=en"><img src="docs/pickwave.svg" width="100%" alt="Pickwave"></a>
</p>

<h3 align="center">Your friends’ picks, all on the same wavelength.</h3>

<p align="center">
  <a href="README.md">简体中文</a>　·　<strong>English</strong>
</p>
<p align="center">
  <a href="https://pickwave.xelope.fun/?lang=en"><strong>Open Pickwave ↗</strong></a>
  &nbsp; · &nbsp; <a href="https://pickwave.xelope.fun/?lang=en#square">Community picks</a>
  &nbsp; · &nbsp; <a href="#run-locally">Run locally</a>
  &nbsp; · &nbsp; <a href="LICENSE">MITNC-1.1</a>
</p>

> **“Let’s save this one for movie night.”**<br>
> By Friday, the link is buried in the group chat. Pickwave keeps your friends’ favorite creator videos, short films, documentaries and movies in one place for the next time you get together.

## What’s on tonight?

**Home opens on your private feed.** If two groups recommend the same short film, you’ll see it once. Mark it as watched and it drops out of your queue. Short on time? Set a runtime limit and tap **Surprise me**.

| To… | Start here |
| --- | --- |
| Get friends together | In **My groups**, create a group and share its eight-character invite code or link. Got a code? Choose **Join with code**. |
| Share a find | Tap **Recommend**. Paste a link, a share message or a Bilibili BV ID, or enter the details yourself. **All groups** includes groups you join later. |
| Pick who gets it | Choose **Selected** when sharing. Go to **My library → My picks** to change groups or remove a pick later. |
| See what’s popular | Switch to **Public** to browse without signing in. Each person gets one vote per title, even when they share it with several groups. |

## Run locally

Install [Node.js](https://nodejs.org/) (24 recommended, 22.13 minimum). Clone the repository or extract the source archive. In the project root, run the same two commands on Windows, macOS or Linux.

```sh
npm ci
npm start
```

Open **[127.0.0.1:5173](http://127.0.0.1:5173/?lang=en)**. The first start builds the app and sets up a local database. Press `Ctrl+C` to stop. Run `npm start` to come back.

Your local database is independent of the live site. To try this with two accounts, open a regular window and a private window. To watch with friends elsewhere, use the same hosted instance.

## Questions

<details>
<summary><strong>Who can see my picks?</strong></summary>

- **Groups** see your username, note and group link. **All groups** keeps sharing with new groups. Choosing **Selected** and selecting every group shares only with the ones you’ve joined so far.
- **Public** counts every recommendation, even if you select no groups. It omits usernames and group names. Notes on new picks appear anonymously by default. You can control the public note and video link separately. Leave personal details out of public notes.
- **Watchlist and Watched** are private and don’t count as votes. Copied and downloaded lists exclude notes and private group links.

</details>

<details>
<summary><strong>How do the lists work?</strong></summary>

A fresh instance starts with an empty public list. The built-in catalog helps you find titles, but only recommendations count. The default ranking counts distinct people per title. Choose **Unanimous** to see what every contributor has recommended. When the last person removes their pick, it leaves the public list.

Your private feed includes only the groups you select. Titles shared across more groups come first, followed by the number of people who recommended them and how recently they did so.

</details>

<details>
<summary><strong>What can owners and admins do?</strong></summary>

Both can rename groups, change membership limits, replace invite codes, pause new joins and remove regular members. The owner can appoint any number of admins, revoke their roles, remove admins, transfer ownership or delete the group. A former owner stays on as an admin after a transfer.

</details>

<details>
<summary><strong>How do I change languages, back up data or host my own instance?</strong></summary>

Use **EN / 中文** in the header. Your browser remembers the choice. You can also link directly to [English](https://pickwave.xelope.fun/?lang=en) or [Chinese](https://pickwave.xelope.fun/?lang=zh). Group names and user submissions stay in their original language.

After changing the source, stop the server, run `npm run build` and restart with `npm start`. To back up local data, stop the server and copy the entire `.wrangler/state/` directory.

Pickwave uses React, Vinext, Cloudflare Workers and D1. For a separate deployment, bind a D1 database as `DB` and apply any pending SQL files from [drizzle](drizzle/) in numeric order. The repository excludes production data and hosting credentials.

[Interface](components/cinema/) · [Groups and picks](lib/club-server.ts) · [Feed logic](lib/shows.ts) · [Video metadata](lib/video-server.ts) · [Schema](db/schema.ts)

</details>

## Source and license

© 2026 [LopoaySyen](https://github.com/LopoaySyen) · [MIT + No Capture 1.1](LICENSE) · `LicenseRef-MITNC-1.1`

The source is available under the restrictions in Section 2. Keep the copyright notice, full license, SPDX identifier and applicable attribution when copying or distributing the project. Third-party and user content belongs to its respective owners. See [Assets and credits](ASSETS.md) and the [license guide](https://github.com/the-shop/mitnc/tree/v1.1).
