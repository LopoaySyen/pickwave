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

> **“I should’ve saved that one for movie night!”**<br>
> You’ve seen it. Your friends probably haven’t. Pool those little regrets and you’ve got a watchlist <del>for people with equally questionable taste</del>.

<p align="center">
  <a href="https://pickwave.xelope.fun/?lang=en"><img src="docs/feed-en.jpg" width="100%" alt="The private feed combines three groups. A slow train to the sea appears once even though two groups recommended it. Watched titles are skipped."></a>
  <br><sub>Home · Private　／　All previews use sample data</sub>
</p>

<h2 align="center">Three group chats. What’s on tonight?</h2>

Open **Private** to see your groups’ picks in one place. Three friends in two groups recommended *A slow train to the sea*. You see one card. Open it to read what each friend had to say.

**Hide watched** is on by default in Private. Turn it off to revisit a pick, or choose **Show watched** when you're all caught up. Your browser remembers this setting separately for Private and Public.

Only got a quarter of an hour? Pick a category, set a 15-minute limit and sort by the number of recommendations. Still undecided? Hit **Surprise me**. Tap **Pick again** to roll the die and give the card a little shake before the next pick appears.

<h2 align="center">Send a good find to the right crowd</h2>

Create a group in [My groups](https://pickwave.xelope.fun/?lang=en#groups) and invite friends with an eight-character code or a link. Tap **Recommend** and paste a link or share message. Pickwave detects the platform and shows the fields for **Creator video** or **Film & TV**. You can correct the details or simply type a title without a link.

<p align="center">
  <img src="docs/pair-en.jpg" width="100%" alt="Choose which groups get a pick. My library lets you edit recommendations, save titles and track what you’ve watched.">
</p>

Found a noodle video at 2 AM? Send it just to *Late bites*. If you change your mind, go to [My library → My picks](https://pickwave.xelope.fun/?lang=en#mine) and tap the group name to pick a different audience.

<h2 align="center">What’s everyone else watching?</h2>

Switch to **Public** to browse community picks. Sharing a title with three groups still counts as one vote. You can read the notes people choose to make public, while their usernames and group names stay private.

<p align="center">
  <a href="https://pickwave.xelope.fun/?lang=en#square"><img src="docs/public-en.jpg" width="100%" alt="Community picks ranked by the number of people who recommended each title, with anonymous notes on the top three."></a>
</p>

<p align="center">
  <a href="https://pickwave.xelope.fun/?lang=en#square"><strong>Browse without signing in ↗</strong></a>
  &nbsp; · &nbsp; <a href="https://pickwave.xelope.fun/?lang=en#groups"><strong>Start a group with friends ↗</strong></a>
</p>

## Share from a video page

Install the [Pickwave extension for Chrome or Edge](https://github.com/LopoaySyen/pickwave-extension/blob/main/README.en.md). Enter your Pickwave site URL and sign in there with the same browser. Click the cat in your toolbar to add a note, choose groups and share the current video. New picks are marked as watched by default.

<p align="center">
  <a href="https://github.com/LopoaySyen/pickwave-extension/blob/main/README.en.md"><img src="docs/extension-en.png" width="100%" alt="The extension’s recommendation form and settings for marking videos as watched by time or playback percentage."></a>
</p>

Turn on **Auto-mark** for the sites you choose. The extension matches playback against existing picks in your browser. Only matched picks update your history. Unmatched links stay on your device.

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
- **Public** counts every recommendation, even if you select no groups. It omits usernames and group names. Notes on new picks appear anonymously by default. You can turn off public notes. New picks share a clean link to the content by default. When no public viewing link is available, choose **Find where to watch** to search by title. Leave personal details out of public notes.
- **Watchlist and Watched** are private and don’t count as votes. Copied and downloaded lists exclude notes and private group links.

</details>

<details>
<summary><strong>How do the lists work?</strong></summary>

The public list and search results start empty. Only titles with active recommendations appear in Public, search results and title suggestions. The default ranking counts distinct people per title. Choose **Unanimous** to see what every contributor has recommended. When the last person withdraws a pick, it disappears from Public and search. Personal watchlists and viewing history stay intact.

Your private feed includes only the groups you select. By default, titles with more individual recommendations come first. Ties go to the title shared across more groups, then to the one recommended most recently.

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

[Interface](components/cinema/) · [Groups and picks](lib/club-server.ts) · [Feed logic](lib/shows.ts) · [Link previews](lib/video-server.ts) · [Schema](db/schema.ts)

</details>

## Source and license

© 2026 [LopoaySyen](https://github.com/LopoaySyen) · [MIT + No Capture 1.1](LICENSE) · `LicenseRef-MITNC-1.1`

The source is available under the restrictions in Section 2. Keep the copyright notice, full license, SPDX identifier and applicable attribution when copying or distributing the project. Third-party and user content belongs to its respective owners. See [Assets and credits](ASSETS.md) and the [license guide](https://github.com/the-shop/mitnc/tree/v1.1).
