import { env } from "cloudflare:workers"
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto"
import { Buffer } from "node:buffer"
import {
  byId,
  byVideoSource,
  videoKey,
  catalog,
  KINDS,
  normalize,
  tidy,
  type Board,
  type Club,
  type Distribution,
  type Entry,
  type Kind,
} from "./shows"
import { parseSource, PLATFORMS, preferredPublicUrl, splitShare, type Source, type Platform } from "./video"
import { resolveVideo } from "./video-server"

export const database = () => {
  if (!env.DB) throw new Error("尚未配置节目单数据库")
  return env.DB
}
export class ClubError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message)
  }
}

type User = { id: string; name: string }
const SESSION_SECONDS = 30 * 86400
type WithHeaders = { headers: Pick<Headers, "get"> }
const sessionId = (req: WithHeaders) =>
  req.headers.get("cookie")?.match(/(?:^|;\s*)tp_session=([^;]+)/)?.[1] ?? ""

export async function viewer(req: WithHeaders) {
  const id = sessionId(req)
  if (!id) return null
  return database()
    .prepare(
      `SELECT u.id, u.name FROM users u JOIN sessions s ON u.id = s.user_id
    WHERE s.id = ? AND s.expires > ?`,
    )
    .bind(id, Date.now())
    .first<User>()
}

// Playback matching happens in the extension. Never request a browsing URL or
// expose private links, group details, notes or invitation codes in this index.
export async function watchIndex(user: User | null) {
  if (!user) return { user: null, shows: [] }
  const { results } = await database().prepare(
    `SELECT DISTINCT r.program_id AS id, r.public_url AS publicUrl, COALESCE(l.watched, 0) AS watched
     FROM recommendations r
     LEFT JOIN library l ON l.program_id=r.program_id AND l.user_id=?`,
  ).bind(user.id).all<{ id: string; publicUrl: string; watched: number }>()
  const shows = results.map(row => ({
    ...row, publicUrl: row.publicUrl || byId.get(row.id)?.publicUrl || "",
  })).filter(row => row.publicUrl)
  return { user: { name: user.name }, shows }
}

export async function board(user: User | null): Promise<Board> {
  const db = database()
  const id = user?.id ?? ""
  const queries = [
    db
      .prepare(
        `SELECT p.id, p.title, p.kind, p.year, p.platform, p.creator, p.duration,
        json_group_array(DISTINCT r.public_url) FILTER (WHERE r.public_url<>'') AS publicUrls,
        json_group_array(r.note) FILTER (WHERE r.publish_note=1 AND r.note<>'') AS publicNotes,
        CASE WHEN p.cover IS NOT NULL THEN '/api/cover/' || p.id ELSE '' END AS poster,
        COUNT(r.user_id) AS votes, COALESCE(MAX(r.created), 0) AS recent
      FROM programs p LEFT JOIN recommendations r ON r.program_id = p.id
      WHERE r.user_id IS NOT NULL OR EXISTS (SELECT 1 FROM library l
        WHERE l.program_id = p.id AND l.user_id = ? AND (l.saved OR l.watched))
      GROUP BY p.id ORDER BY votes DESC, recent DESC`,
      )
      .bind(id),
    db.prepare("SELECT COUNT(DISTINCT user_id) AS people FROM recommendations"),
  ]
  // Private sections are scoped to the authenticated user, never a client-supplied user id.
  if (user)
    queries.push(
      db
        .prepare(
          `SELECT c.id, c.name, c.code, c.member_limit AS memberLimit, c.join_open AS joinOpen,
        (c.owner = m.user_id) AS owner, (c.owner = m.user_id OR m.is_admin = 1) AS admin,
        (SELECT json_group_array(json_object('name',u.name,'role',
          CASE WHEN c.owner=a.user_id THEN 'owner' WHEN a.is_admin=1 THEN 'admin' ELSE 'member' END))
          FROM members a JOIN users u ON u.id=a.user_id WHERE a.club_id=c.id) AS members
      FROM clubs c JOIN members m ON c.id=m.club_id WHERE m.user_id = ? ORDER BY m.joined DESC`,
        )
        .bind(id),
      db
        .prepare(
          `SELECT r.program_id AS id, u.name, mine.club_id AS club, r.note, r.url, r.created
      FROM members mine
      JOIN members author ON author.club_id=mine.club_id
      JOIN users u ON u.id=author.user_id
      JOIN recommendations r ON r.user_id=author.user_id
      WHERE mine.user_id = ? AND (
        r.share_scope='all' OR EXISTS (
          SELECT 1 FROM shares s WHERE s.club_id=mine.club_id
            AND s.user_id=r.user_id AND s.program_id=r.program_id
        )
      ) ORDER BY r.created DESC`,
        )
        .bind(id),
      db
        .prepare(
          "SELECT program_id AS id, note, publish_note AS publishNote, url, public_url AS publicUrl, share_scope AS scope, created FROM recommendations WHERE user_id = ? ORDER BY created DESC",
        )
        .bind(id),
      db
        .prepare(
          "SELECT program_id AS id, saved, watched, changed FROM library WHERE user_id = ? AND (watched OR saved) ORDER BY changed DESC",
        )
        .bind(id),
    )
  const [shows, total, clubs, shares, picks, library] = await db.batch<Record<string, unknown>>(queries)
  return {
    user: user ? { name: user.name } : null,
    shows: shows.results.map(
      ({ publicUrls, ...row }) =>
        ({
          ...row,
          publicNotes: JSON.parse(String(row.publicNotes)),
          poster: byId.get(String(row.id))?.poster || row.poster,
          publicUrl: byId.get(String(row.id))?.publicUrl || preferredPublicUrl(JSON.parse(String(publicUrls))),
        }) as Entry,
    ),
    people: Number(total.results[0].people),
    clubs: (clubs?.results ?? []).map(
      (row) => ({ ...row, members: JSON.parse(String(row.members)) }) as Club,
    ),
    shares: (shares?.results ?? []) as Board["shares"],
    picks: (picks?.results ?? []) as Board["picks"],
    library: (library?.results ?? []) as Board["library"],
  }
}

type Input = Record<string, unknown>
function field(value: unknown, max: number, message: string, optional = false) {
  const result = typeof value === "string" ? value.trim() : ""
  if ((!optional && !result) || result.length > max) throw new ClubError(message)
  return result
}

async function signIn(input: Input, request: Request) {
  const db = database()
  const name = field(input.name, 18, "请填写 2 至 18 个字符的昵称。")
  if (name.length < 2 || /\s/.test(name)) throw new ClubError("昵称至少 2 个字符，不能有空格。")
  const login = name.normalize("NFKC").toLowerCase()
  const password = typeof input.password === "string" ? input.password : ""
  if (password.length < 8 || password.length > 128) throw new ClubError("密码长度应为 8 至 128 个字符。")
  const create = input.action === "register"
  const existing = await db
    .prepare("SELECT * FROM users WHERE login = ?")
    .bind(login)
    .first<User & { salt: string; verifier: string }>()
  if (create && existing) throw new ClubError("昵称已被使用，换一个试试，或直接登录。", 409)
  const user: User = existing ? { id: existing.id, name: existing.name } : { id: crypto.randomUUID(), name }
  const salt = existing?.salt || randomBytes(16).toString("hex")
  const verifier = scryptSync(password, salt, 32)
  if (!create && (!existing || !timingSafeEqual(verifier, Buffer.from(existing.verifier, "hex"))))
    throw new ClubError("昵称或密码不正确，请重新输入。", 400)
  const session = randomBytes(32).toString("hex")
  const writes = []
  if (create)
    writes.push(
      db
        .prepare("INSERT INTO users (id,name,login,salt,verifier) VALUES (?,?,?,?,?)")
        .bind(user.id, name, login, salt, verifier.toString("hex")),
    )
  writes.push(
    db.prepare("DELETE FROM sessions WHERE expires <= ? OR id = ?").bind(Date.now(), sessionId(request)),
    db
      .prepare("INSERT INTO sessions (id,user_id,expires) VALUES (?,?,?)")
      .bind(session, user.id, Date.now() + SESSION_SECONDS * 1000),
  )
  await db.batch(writes)
  return { user, session }
}

export function cookie(request: Request, session: string) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : ""
  return (
    "tp_session=" +
    session +
    "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" +
    (session ? SESSION_SECONDS : 0) +
    secure
  )
}

function inviteCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  return Array.from(randomBytes(8), (value) => alphabet[value % alphabet.length]).join("")
}

async function editClub(user: User, input: Input) {
  const db = database()
  const now = Date.now()
  if (input.action === "create") {
    const id = crypto.randomUUID()
    const name = field(input.name, 30, "群名请填写 1 至 30 个字符。")
    await db.batch([
      db
        .prepare("INSERT INTO clubs (id, name, code, owner, created) VALUES (?,?,?,?,?)")
        .bind(id, name, inviteCode(), user.id, now),
      db.prepare("INSERT INTO members (club_id,user_id,joined) VALUES (?,?,?)").bind(id, user.id, now),
    ])
    return id
  }
  if (input.action === "join") {
    const code = field(input.code, 20, "请输入邀请码。").toUpperCase().replace(/[\s-]/g, "")
    // Check the code, switch and seat count in the same statement that takes a seat.
    const joined = await db
      .prepare(
        `INSERT OR IGNORE INTO members (club_id,user_id,joined)
        SELECT id, ?, ? FROM clubs c WHERE code=? AND join_open=1 AND
          (member_limit IS NULL OR (SELECT COUNT(*) FROM members WHERE club_id=c.id)<member_limit)
        RETURNING club_id AS id`,
      )
      .bind(user.id, now, code)
      .first<{ id: string }>()
    if (joined) return joined.id
    const reason = await db
      .prepare(
        `SELECT join_open, EXISTS(SELECT 1 FROM members WHERE club_id=c.id AND user_id=?) AS joined
         FROM clubs c WHERE code=?`,
      )
      .bind(user.id, code)
      .first<{ join_open: number; joined: number }>()
    if (!reason) throw new ClubError("邀请码无效或已更换，请向群友确认。", 404)
    if (reason.joined) throw new ClubError("你已经在这个群组里了。", 409)
    if (!reason.join_open) throw new ClubError("群组已暂停加入，请联系管理员。", 403)
    throw new ClubError("群组人数已满，请联系管理员。", 409)
  }
  const id = field(input.club, 64, "请选择群组。")
  const club = await db
    .prepare(
      `SELECT c.owner, m.is_admin AS admin FROM clubs c
      JOIN members m ON m.club_id=c.id WHERE c.id=? AND m.user_id=?`,
    )
    .bind(id, user.id)
    .first<{ owner: string; admin: number }>()
  if (!club) throw new ClubError("你不在这个群组里。", 403)
  const owner = club.owner === user.id
  if (input.action === "leave") {
    if (owner) throw new ClubError("请先转让群主，再退出群组。")
    await db.prepare("DELETE FROM members WHERE club_id=? AND user_id=? AND user_id<>(SELECT owner FROM clubs WHERE id=?)")
      .bind(id, user.id, id).run()
    return ""
  }
  if (!owner && !club.admin) throw new ClubError("只有群主或管理员能执行此操作。", 403)
  if (input.action === "settings" || input.action === "rotate") {
    const updates: string[] = []
    const values: (string | number | null)[] = []
    if (input.action === "rotate" || input.code !== undefined) {
      const code = input.action === "rotate" ? inviteCode()
        : field(input.code, 20, "请填写邀请码。").toUpperCase().replace(/[\s-]/g, "")
      if (!/^[A-Z0-9]{8}$/.test(code)) throw new ClubError("邀请码需为 8 位英文字母或数字。")
      updates.push("code=?")
      values.push(code)
    }
    if (input.name !== undefined) {
      updates.push("name=?")
      values.push(field(input.name, 30, "群名请填写 1 至 30 个字符。"))
    }
    if (input.joinOpen !== undefined) {
      if (typeof input.joinOpen !== "boolean") throw new ClubError("请选择是否开放加入。")
      updates.push("join_open=?")
      values.push(Number(input.joinOpen))
    }
    const limit = input.memberLimit
    if (limit !== undefined) {
      if (limit !== null && (typeof limit !== "number" || !Number.isSafeInteger(limit) || limit < 1))
        throw new ClubError("人数上限必须是正整数，留空表示不限。")
      updates.push("member_limit=?")
      values.push(limit)
    }
    if (!updates.length) throw new ClubError("没有要保存的修改。")
    try {
      const result = await db
        .prepare(
          `UPDATE clubs SET ${updates.join(",")} WHERE id=?
          AND (? IS NULL OR (SELECT COUNT(*) FROM members WHERE club_id=clubs.id)<=?)`,
        )
        .bind(...values, id, limit ?? null, limit ?? null)
        .run()
      if (!result.meta.changes) throw new ClubError("人数上限不能低于当前成员数。", 409)
    } catch (err) {
      if (String(err).includes("UNIQUE constraint failed: clubs.code"))
        throw new ClubError("这个邀请码已被使用，请换一个。", 409)
      throw err
    }
    return id
  }
  if (!owner && input.action !== "removeMember") throw new ClubError("只有群主能执行此操作。", 403)
  if (input.action === "disband") {
    await db.prepare("DELETE FROM clubs WHERE id=? AND owner=?").bind(id, user.id).run()
    return ""
  }
  const name = field(input.member, 18, "请选择群成员。")
  const member = await db
    .prepare("SELECT u.id, m.is_admin AS admin FROM members m JOIN users u ON u.id=m.user_id WHERE m.club_id=? AND u.name=?")
    .bind(id, name)
    .first<{ id: string; admin: number }>()
  if (!member) throw new ClubError("对方已不在本群。", 404)
  if (member.id === user.id) throw new ClubError("不能对自己执行此操作。")
  if (member.id === club.owner) throw new ClubError("不能更改群主的身份或移出群主。", 403)
  if (input.action === "removeMember") {
    if (!owner && member.admin) throw new ClubError("只有群主能移出管理员。", 403)
    const result = await db
      .prepare(
        `DELETE FROM members WHERE club_id=? AND user_id=?
         AND user_id<>(SELECT owner FROM clubs WHERE id=?) AND (?=1 OR is_admin=0)`,
      )
      .bind(id, member.id, id, Number(owner))
      .run()
    if (!result.meta.changes) throw new ClubError("成员状态已变化，请刷新后再试。", 409)
  } else if (input.action === "setAdmin") {
    if (typeof input.admin !== "boolean") throw new ClubError("请选择要设置的身份。")
    await db.prepare("UPDATE members SET is_admin=? WHERE club_id=? AND user_id=?")
      .bind(Number(input.admin), id, member.id).run()
  } else if (input.action === "transfer") {
    // The owner is always an administrator. Retain that role after handing over.
    const [transfer] = await db.batch([
      db.prepare(`UPDATE clubs SET owner=? WHERE id=? AND owner=?
        AND EXISTS (SELECT 1 FROM members WHERE club_id=clubs.id AND user_id=?)`)
        .bind(member.id, id, user.id, member.id),
      db.prepare("UPDATE members SET is_admin=1 WHERE club_id=? AND user_id=? AND changes()=1")
        .bind(id, user.id),
    ])
    if (!transfer.meta.changes) throw new ClubError("群主或成员状态已变化，请刷新后再试。", 409)
  }
  return id
}

async function program(input: Input, source: Source | null = null) {
  const db = database()
  const specified = typeof input.id === "string" ? input.id : ""
  let known = byId.get(specified)
  if (specified && !known) {
    const existing = await db
      .prepare("SELECT id,kind,normalized FROM programs WHERE id=?")
      .bind(specified)
      .first<{ id: string; kind: Kind; normalized: string }>()
    if (!existing) throw new ClubError("节目不存在，请刷新后重试。", 404)
    if (existing.kind === "自媒体" && source) {
      const key = videoKey(source, "", "", "")
      if (existing.normalized.startsWith("video:") && existing.normalized !== key)
        throw new ClubError("链接指向其他视频，请另建一条推荐。")
      if (!existing.normalized.startsWith("video:")) {
        // A title entered without a URL can be linked later if the video isn't already listed.
        const duplicate = await db
          .prepare("SELECT id FROM programs WHERE normalized=? AND kind='自媒体'")
          .bind(key)
          .first()
        if (duplicate)
          throw new ClubError("这个链接已收录，请在对应视频里推荐。")
        await db
          .prepare(
            "UPDATE programs SET normalized=?, platform=CASE WHEN ?='其他平台' THEN platform ELSE ? END WHERE id=?",
          )
          .bind(key, source.platform, source.platform, specified)
          .run()
      }
    }
    return existing.id
  }
  if (!specified && input.action !== "recommend") throw new ClubError("请选择节目。")
  if (!known && input.kind === "自媒体" && source) known = byVideoSource.get(source.identity)
  const title = known?.title || tidy(field(input.title, 200, "节目标题请填写 1 至 200 个字符。"))
  if (!normalize(title)) throw new ClubError("请输入有效的标题。")
  const kind = known?.kind || (input.kind as Kind)
  if (!KINDS.includes(kind)) throw new ClubError("请选择节目类型。")
  const video = kind === "自媒体"
  const year = video ? 0 : known?.year || Number(input.year || 0)
  if ((year && (!Number.isInteger(year) || year < 1880 || year > 2100)) || !Number.isFinite(year))
    throw new ClubError("请填写 1880 至 2100 之间的年份，或留空。")
  const platform = video
    ? known?.platform ||
      (source && source.platform !== "其他平台" ? source.platform : (input.platform as string)) ||
      "其他平台"
    : ""
  if (video && !PLATFORMS.includes(platform as Platform)) throw new ClubError("请选择视频平台。")
  const creator = video
    ? known?.creator || field(input.creator, 64, "创作者名称最多 64 个字符。", true)
    : ""
  const duration = video ? known?.duration || Number(input.duration || 0) : 0
  if (!Number.isSafeInteger(duration) || duration < 0 || duration > 604800)
    throw new ClubError("请检查视频时长。")
  if (known?.publicUrl) {
    const ref = parseSource(known.publicUrl)!
    if (source && source.identity !== ref.identity)
      throw new ClubError("链接指向其他视频，请另建一条推荐。")
    source = ref
  }
  const key = video ? videoKey(source, title, creator, platform) : normalize(title)
  if (!video)
    known ??= catalog.find(
      (p) => p.kind === kind && normalize(p.title) === key && (!year || p.year === year),
    )
  if (!video && !known && !year) {
    const matches = await db
      .prepare("SELECT id FROM programs WHERE normalized = ? AND kind = ? LIMIT 2")
      .bind(key, kind)
      .all<{ id: string }>()
    if (matches.results.length === 1) return matches.results[0].id
    if (matches.results.length > 1) throw new ClubError("有多个同名节目，请选择已有条目或填写年份。")
  }
  const cover = known?.poster ? "" : field(input.cover, 240000, "封面过大，请换一张图片。", true)
  if (cover && !/^data:image\/(webp|jpeg|png);base64,[a-zA-Z0-9+/]+=*$/.test(cover))
    throw new ClubError("请重新选择封面图片。")
  const existing = await db
    .prepare(
      `INSERT INTO programs (id,title,normalized,kind,year,cover,platform,creator,duration) VALUES (?,?,?,?,?,?,?,?,?)
    ON CONFLICT(normalized,kind,year) DO UPDATE SET cover=COALESCE(programs.cover, excluded.cover),
      creator=CASE WHEN programs.creator='' THEN excluded.creator ELSE programs.creator END,
      duration=CASE WHEN programs.duration=0 THEN excluded.duration ELSE programs.duration END RETURNING id`,
    )
    .bind(
      known?.id || crypto.randomUUID(),
      known?.title || title,
      key,
      kind,
      known?.year ?? year,
      cover || null,
      platform,
      creator,
      duration,
    )
    .first<{ id: string }>()
  return existing!.id
}

// Legacy clients submitted an explicit list. An omitted scope on a new recommendation means all groups.
async function readDistribution(user: User, input: Input): Promise<Distribution | null> {
  if (input.scope === undefined && input.groups === undefined) return null
  if (input.scope === "all") return { scope: "all", groups: [] }
  if ((input.scope !== undefined && input.scope !== "selected") || !Array.isArray(input.groups))
    throw new ClubError("请选择有效的同步范围。")
  const db = database()
  const groups = [...new Set(input.groups.map((id) => field(id, 64, "请选择有效的群组。")))]
  if (groups.length) {
    const memberships = await db
      .prepare("SELECT club_id FROM members WHERE user_id = ?")
      .bind(user.id)
      .all<{ club_id: string }>()
    const mine = new Set(memberships.results.map((x) => x.club_id))
    if (groups.some((id) => !mine.has(id))) throw new ClubError("你只能分享到自己加入的群组。", 403)
  }
  return { scope: "selected", groups }
}

function replaceSelections(user: User, id: string, groups: string[]) {
  const db = database()
  return [
    db.prepare("DELETE FROM shares WHERE user_id=? AND program_id=?").bind(user.id, id),
    ...groups.map((group) =>
      db.prepare("INSERT INTO shares (user_id,program_id,club_id) VALUES (?,?,?)").bind(user.id, id, group),
    ),
  ]
}

async function editDistribution(user: User, input: Input) {
  const id = field(input.id, 64, "请选择要编辑的推荐。")
  const sharing = await readDistribution(user, input)
  if (!sharing) throw new ClubError("请选择同步范围。")
  const db = database()
  const mine = await db
    .prepare("SELECT 1 FROM recommendations WHERE user_id=? AND program_id=?")
    .bind(user.id, id)
    .first()
  if (!mine) throw new ClubError("这条推荐已撤回，或不属于你。", 404)
  await db.batch([
    db
      .prepare("UPDATE recommendations SET share_scope=? WHERE user_id=? AND program_id=?")
      .bind(sharing.scope, user.id, id),
    ...replaceSelections(user, id, sharing.groups),
  ])
  return id
}

async function recommend(user: User, input: Input) {
  const db = database()
  const sharing = await readDistribution(user, input)
  const note = field(input.note, 260, "推荐语最多 260 字。", true)
  const raw = field(input.url, 4096, "链接过长。", true)
  const video =
    input.kind === "自媒体" || (typeof input.id === "string" && byId.get(input.id)?.kind === "自媒体")
  let source = raw ? (video ? splitShare(raw)?.source : parseSource(raw)) || null : null
  if (raw && !source) throw new ClubError("请填写有效的观看链接，或留空。")
  if (source) source = await resolveVideo(source)
  const url = source?.url || ""
  const id = await program(input, source)
  const previous = await db
    .prepare("SELECT url, public_url FROM recommendations WHERE user_id=? AND program_id=?")
    .bind(user.id, id)
    .first<{ url: string; public_url: string }>()
  if (!input.id && previous)
    throw new ClubError("你已经推荐过这个节目，请在「我推荐的」中编辑。", 409)
  // Editing a note never republishes a previously private link.
  const wasPrivate = previous?.url === raw && !previous.public_url
  const publicUrl = wasPrivate ? "" : source?.publicUrl || ""
  const now = Date.now()
  const writes = [
    db
      .prepare(
        `INSERT INTO recommendations (user_id,program_id,note,publish_note,url,public_url,created,share_scope) VALUES (?,?,?,?,?,?,?,?)
      ON CONFLICT(user_id,program_id) DO UPDATE SET note=excluded.note,url=excluded.url,
        publish_note=excluded.publish_note,public_url=excluded.public_url,share_scope=COALESCE(?,recommendations.share_scope)`,
      )
      .bind(
        user.id, id, note, Number(input.publishNote === true), url, publicUrl, now,
        sharing?.scope ?? "all", sharing?.scope ?? null,
      ),
    ...(sharing ? replaceSelections(user, id, sharing.groups) : []),
  ]
  if (typeof input.watched === "boolean") writes.push(statusWrite(user.id, id, "watched", input.watched))
  await db.batch(writes)
  return id
}

function statusWrite(user: string, id: string, field: "watched" | "saved", value: boolean) {
  return database()
    .prepare(
      `INSERT INTO library (user_id,program_id,${field},changed) VALUES (?,?,?,?)
    ON CONFLICT(user_id,program_id) DO UPDATE SET ${field}=excluded.${field}, changed=excluded.changed`,
    )
    .bind(user, id, Number(value), Date.now())
}

export type Change = { user: User | null; session?: string; id?: string; changed?: string[] }
export async function applyChange(req: Request, input: Input): Promise<Change> {
  const action = input.action
  if (action === "register" || action === "login") return signIn(input, req)
  if (action === "logout") {
    await database().prepare("DELETE FROM sessions WHERE id=?").bind(sessionId(req)).run()
    return { user: null, session: "" }
  }
  const user = await viewer(req)
  if (!user) throw new ClubError("请先登录。", 401)
  if (input.account !== undefined && input.account !== user.name)
    throw new ClubError("登录账号已更改，请重新打开扩展。", 409)
  if (action === "watched" && input.existingOnly === true) {
    const id = field(input.id, 64, "请选择节目。")
    // This path must never call program(), which can import a catalog title.
    if (input.value !== true) throw new ClubError("无效的观看记录。")
    const { results } = await database().prepare(
      `INSERT INTO library (user_id,program_id,changed,watched)
       SELECT ?1, p.id, ?2, 1 FROM programs p
       WHERE p.id=?3 AND EXISTS (SELECT 1 FROM recommendations r WHERE r.program_id=p.id)
       ON CONFLICT(user_id,program_id) DO UPDATE SET watched=1, changed=excluded.changed
       WHERE library.watched=0 RETURNING program_id AS id`,
    ).bind(user.id, Date.now(), id).all<{ id: string }>()
    return { user, changed: results.map(row => row.id) }
  }
  if (["create", "join", "leave", "rotate", "disband", "settings", "setAdmin", "transfer", "removeMember"].includes(String(action)))
    return { user, id: await editClub(user, input) }
  if (action === "recommend") return { user, id: await recommend(user, input) }
  if (action === "sharing") return { user, id: await editDistribution(user, input) }
  if (action === "withdraw") {
    const id = field(input.id, 64, "请选择要撤回的节目。")
    await database()
      .prepare("DELETE FROM recommendations WHERE user_id=? AND program_id=?")
      .bind(user.id, id)
      .run()
    return { user }
  }
  if (action === "watched" && Array.isArray(input.ids) && typeof input.value === "boolean") {
    const ids = input.ids.map(id => field(id, 64, "节目不存在，请刷新后重试。"))
    // A single statement only touches this account's watched flag. RETURNING excludes
    // already watched items, so undo cannot clear an earlier viewing.
    const query = input.value
      ? `INSERT INTO library(user_id, program_id, changed, watched)
         SELECT ?1, id, ?2, 1 FROM programs WHERE id IN (SELECT value FROM json_each(?3))
         ON CONFLICT(user_id, program_id) DO UPDATE SET watched=1, changed=excluded.changed
         WHERE library.watched=0 RETURNING program_id AS id`
      : `UPDATE library SET watched=0, changed=?2
         WHERE user_id=?1 AND watched=1 AND program_id IN (SELECT value FROM json_each(?3))
         RETURNING program_id AS id`
    const { results } = await database().prepare(query)
      .bind(user.id, Date.now(), JSON.stringify(ids)).all<{ id: string }>()
    return { user, changed: results.map(row => row.id) }
  }
  if ((action === "watched" || action === "saved") && typeof input.value === "boolean") {
    const id = await program(input)
    await statusWrite(user.id, id, action, input.value).run()
    return { user, id }
  }
  throw new ClubError("操作无效。")
}
