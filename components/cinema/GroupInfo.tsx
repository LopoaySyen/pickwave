import { useLocale } from "./locale"
import { useState } from "react"
import { Check, ChevronDown, Copy, Crown, Link2, RefreshCw, Search, Settings2, ShieldCheck, UsersRound } from "lucide-react"
import { joinStatus, type Club } from "@/lib/shows"
import { errorText, invite, useCinema } from "./store"

type Props = { club: Club }

function Invitation({ club }: Props) {
  const { t, en, label } = useLocale()
  const { open, message, update } = useCinema()
  const status = label(joinStatus(club))
  async function copy(text: string, feedback: string) {
    try {
      await navigator.clipboard.writeText(text)
      message(feedback)
    } catch {
      message(t("无法写入剪贴板，请长按或选中邀请码复制", "Couldn’t copy. Select the code and copy it manually."))
    }
  }
  const changeCode = () =>
    open({
      type: "confirm",
      title: t("更换邀请码？", "Replace the invite code?"),
      label: t("更换邀请码", "Replace code"),
      body: t("之前的邀请码和邀请链接会失效，已有成员不受影响。", "The old code and link will stop working. Current members won’t be affected."),
      action: async () => {
        await update("rotate", { club: club.id })
        open({ type: "invite", group: club.id })
        message(t("已生成新邀请码", "New invite code generated"))
      },
    })
  return (
    <>
      <div className="invite">
        <span>{t("群组邀请码", "Invite code")}</span>
        <strong>{invite(club.code)}</strong>
        {status ? <b>{status}</b> : (
          <button className="btn dark" onClick={() => copy(club.code, t("邀请码已复制", "Invite code copied"))}>
            <Copy size={17} />{t("复制邀请码", "Copy code")}
          </button>
        )}
      </div>
      <div className="split">
        {!status && (
          <button
            className="text-button"
            onClick={() => copy(location.origin + location.pathname + (en ? "?lang=en" : "") + "#join/" + club.code, t("邀请链接已复制", "Invite link copied"))}
          >
            <Link2 size={17} />{t("复制邀请链接", "Copy invite link")}
          </button>
        )}
        {!!club.admin && (
          <button className="text-button" onClick={changeCode}>
            <RefreshCw size={16} />{t("更换邀请码", "Replace code")}
          </button>
        )}
      </div>
      <p className="help">
        {status ? t("当前无法加入，请在群组设置中查看入群条件。", "This group isn’t accepting members. Check its joining settings.") : t("拿到邀请码的人可以在群组开放且名额充足时加入。", "Anyone with this code can join while the group is open and has room.")}
      </p>
    </>
  )
}

function Settings({ club }: Props) {
  const { t, en, feedback } = useLocale()
  const { busy, update, message } = useCinema()
  const [name, setName] = useState(club.name)
  const [limit, setLimit] = useState(String(club.memberLimit ?? ""))
  const [code, setCode] = useState(club.code)
  const [joinOpen, setJoinOpen] = useState(!!club.joinOpen)
  const [error, setError] = useState("")
  const max = limit === "" ? null : Number(limit)
  const cleanCode = code.toUpperCase().replace(/[\s-]/g, "")
  const changedCode = cleanCode !== club.code
  const updates = {
    ...(name.trim() !== club.name && { name: name.trim() }),
    ...(max !== club.memberLimit && { memberLimit: max }),
    ...(joinOpen !== !!club.joinOpen && { joinOpen }),
    ...(changedCode && { code: cleanCode }),
  }
  return (
    <form className="stack club-form" onSubmit={async (event) => {
      event.preventDefault()
      setError("")
      if (max !== null && (!Number.isSafeInteger(max) || max < club.members.length)) {
        setError(en ? "The limit must be at least " + club.members.length + "." : "群里已有 " + club.members.length + " 人，上限不能低于当前人数。")
        return
      }
      if (!/^[A-Z0-9]{8}$/.test(cleanCode)) {
        setError(t("邀请码需为 8 位英文字母或数字。", "Use 8 letters (A–Z) or digits."))
        return
      }
      try {
        await update("settings", { club: club.id, ...updates })
        message(changedCode ? t("已保存，旧邀请码和链接已失效", "Saved. The old code and link no longer work.") : t("群组设置已保存", "Group settings saved"))
      } catch (err) {
        setError(feedback(errorText(err)))
      }
    }}>
      <div className="club-fields">
        <label className="field">{t("群组名称", "Group name")}
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} required />
        </label>
        <label className="field">{t("人数上限", "Member limit")}
          <input type="number" inputMode="numeric" placeholder={t("留空不限", "Unlimited")} value={limit} onChange={(e) => setLimit(e.target.value)} />
        </label>
      </div>
      <div className="join-toggle">
        <div>
          <b>{t("开放加入", "Allow joins")}</b>
          <p className="help">{joinOpen ? t("有邀请码就能加入，满员后暂停。", "Invite codes work until the group fills up.") : t("暂停后，邀请码和链接暂时失效。", "Invite codes and links are paused.")}</p>
        </div>
        <button type="button" role="switch" aria-checked={joinOpen} aria-label={t("开放加入", "Allow joins")} onClick={() => setJoinOpen(!joinOpen)} />
      </div>
      <div>
        <label htmlFor="custom-code" className="code-title">{t("群组邀请码", "Invite code")}</label>
        <div className="code-editor">
          <label className="field">
            <input id="custom-code" className="code-input" value={code} required maxLength={12}
              onChange={(e) => setCode(e.target.value.toUpperCase())} />
          </label>
          <button className="btn soft" type="button" onClick={() => {
            const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
            setCode(Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => chars[n % chars.length]).join(""))
          }}><RefreshCw size={15} />{t("随机生成", "Generate")}</button>
        </div>
        <p className={changedCode ? "help code-warning" : "help"}>
          {changedCode ? t("保存后，旧邀请码和邀请链接会失效。", "Saving will invalidate the old invite code and link.") : t("邀请码由 8 位英文字母或数字组成。", "Use 8 letters (A–Z) or digits.")}
        </p>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit" disabled={busy || !Object.keys(updates).length} className="btn dark">
        <Check size={17} />{busy ? t("保存中…", "Saving…") : t("保存设置", "Save settings")}
      </button>
    </form>
  )
}


const order = { owner: 0, admin: 1, member: 2 }
type MemberCommand = "promote" | "demote" | "transfer" | "remove"



function revealActions(element: HTMLDivElement | null) {
  element?.scrollIntoView({ block: "nearest" })
}

function Members({ club }: Props) {
  const { t, en, feedback } = useLocale()
  const labels = { promote: t("设为管理员", "Make admin"), demote: t("取消管理员", "Remove admin role"), transfer: t("转让群主", "Transfer ownership"), remove: t("移出群组", "Remove") }
  const roles = { owner: t("群主", "Owner"), admin: t("管理员", "Admin"), member: t("成员", "Member") }
  const { data, update, busy, message } = useCinema()
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState("")
  const [pending, setPending] = useState<MemberCommand | null>(null)
  const [error, setError] = useState("")
  const members = club.members
    .filter((m) => m.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => order[a.role] - order[b.role] || a.name.localeCompare(b.name, en ? "en" : "zh-CN"))
  function select(name: string) {
    setSelected(name)
    setPending(null)
    setError("")
  }
  const prompts = en ? {
    promote: "Make " + selected + " an admin? They can change settings, manage invite codes and remove regular members.",
    demote: "Remove admin access for " + selected + "? They’ll stay in the group.",
    transfer: "Transfer ownership to " + selected + "? You’ll become an admin. Only the new owner will be able to transfer or delete the group.",
    remove: "Remove " + selected + " and their picks from this group? They can rejoin with a valid code if there’s room and the group is open.",
  } : {
    promote: "将「" + selected + "」设为管理员？对方将能修改群组设置、管理邀请码和移出普通成员。",
    demote: "取消「" + selected + "」的管理员身份？对方仍会留在群里。",
    transfer: "将群主转让给「" + selected + "」？你将成为管理员。今后只有新群主可以转让群主或解散群组。",
    remove: "将「" + selected + "」移出群组？对方的推荐会从本群移除。群组开放且有空位时，对方仍可凭有效邀请码加入。",
  }
  async function confirm(command: MemberCommand) {
    const input = { club: club.id, member: selected }
    try {
      if (command === "promote" || command === "demote") {
        await update("setAdmin", { ...input, admin: command === "promote" })
      } else {
        await update(command === "remove" ? "removeMember" : "transfer", input)
      }
      select("")
      message(command === "remove" ? t("已移出群组", "Member removed") : command === "transfer" ? t("已将群主转让给 ", "Ownership transferred to ") + selected : t("已更新成员身份", "Member role updated"))
    } catch (err) {
      setError(feedback(errorText(err)))
    }
  }
  return (
    <section className="club-roster">
      {!!club.owner && <p className="help">{t("管理员人数不限，群主可转让给任意群友。", "You can add any number of admins or transfer ownership to another member.")}</p>}
      {!club.owner && !!club.admin && <p className="help">{t("你可以移出普通成员。管理员由群主任免。", "You can remove regular members. Only the owner can change admin roles.")}</p>}
      {(club.members.length > 6 || query) && (
        <label className="field member-search">
          <Search size={17} />
          <input type="search" aria-label={t("搜索群成员", "Find a member")} placeholder={t("搜索群成员", "Find a member")} value={query}
            onChange={(e) => { setQuery(e.target.value); select("") }} />
        </label>
      )}
      <ul className="member-list">
        {members.map(({ name, role }, index) => {
          const self = data.user?.name === name
          const canEdit = !self && role !== "owner" && (club.owner || (club.admin && role === "member"))
          const expanded = !!canEdit && selected === name
          const actions: MemberCommand[] = club.owner
            ? [role === "admin" ? "demote" : "promote", "transfer", "remove"] : ["remove"]
          return (
            <li key={name}>
              <div className="member-line">
                <span className={"avatar tone-" + (index % 5)}>{Array.from(name)[0]}</span>
                <b>{name}{self && <small>{t("（我）", " (you)")}</small>}</b>
                <span className={"role-tag " + role}>
                  {role === "owner" && <Crown size={14} />}
                  {role === "admin" && <ShieldCheck size={14} />}
                  {roles[role]}
                </span>
                {!!canEdit && (
                  <button type="button" className="member-more" disabled={busy} aria-expanded={expanded}
                    aria-label={t("管理成员 ", "Manage ") + name} onClick={() => select(expanded ? "" : name)}>
                    {t("管理", "Manage")}<ChevronDown size={15} />
                  </button>
                )}
              </div>
              {expanded && (pending ? (
                <div key="confirm" ref={revealActions} className="member-confirm">
                  <p>{prompts[pending]}</p>
                  {error && <p className="error" role="alert">{error}</p>}
                  <div className="member-actions">
                    <button disabled={busy} onClick={() => select(name)}>{t("取消", "Cancel")}</button>
                    <button className={pending === "remove" ? "danger-text" : "accept"}
                      disabled={busy} onClick={() => confirm(pending)}>{en ? "Confirm" : "确认" + labels[pending]}</button>
                  </div>
                </div>
              ) : (
                <div key="actions" ref={revealActions} className="member-actions">
                  {actions.map((action) => (
                    <button key={action} className={action === "remove" ? "danger-text" : ""}
                      disabled={busy} onClick={() => setPending(action)}>{labels[action]}</button>
                  ))}
                </div>
              ))}
            </li>
          )
        })}
      </ul>
      {!members.length && <p className="help">{t("找不到匹配的群成员。", "No matching members.")}</p>}
    </section>
  )
}

export function GroupInfo({ club, manage }: Props & { manage: boolean }) {
  const { t, en, label } = useLocale()
  const { open, update, go, message, busy } = useCinema()
  const [showMembers, setShowMembers] = useState(false)
  const owner = !!club.owner
  const exit = owner ? t("解散群组", "Delete group") : t("退出群组", "Leave group")
  const leave = () =>
    open({
      type: "confirm",
      title: en ? (owner ? "Delete " : "Leave ") + club.name + "?" : (owner ? "解散" : "退出") + "「" + club.name + "」？",
      body: owner ? t("所有成员都会离开本群，群组节目单将被删除。此操作无法撤销，个人推荐仍会保留。", "This permanently deletes the group and its list for everyone. Each person keeps their own picks.")
        : t("退出后，你将无法查看本群的节目单。你自己的推荐仍会保留。", "You’ll lose access to this group’s list. Your own recommendations will stay in your library."),
      label: exit,
      action: async () => {
        await update(owner ? "disband" : "leave", { club: club.id })
        go("groups")
        message(owner ? t("群组已解散", "Group deleted") : t("已退出群组", "Left the group"))
      },
    })
  return (
    <div className="stack">
      <div>
        <h2 id="dialog-title">{manage ? t("群组设置", "Group settings") : t("邀请群友", "Invite")}</h2>
        <p className="club-summary">
          {club.name} · {club.members.length}{club.memberLimit ? " / " + club.memberLimit : ""}{en ? club.members.length === 1 && !club.memberLimit ? " member" : " members" : " 位成员"}
          {joinStatus(club) && " · " + label(joinStatus(club))}
        </p>
      </div>
      {manage ? (
        <>
          {!!club.admin && (
            <div className="manage-switch" role="group" aria-label={t("群组管理", "Manage group")}>
              <button aria-pressed={!showMembers} onClick={() => setShowMembers(false)}><Settings2 size={17} />{t("基本设置", "Settings")}</button>
              <button aria-pressed={showMembers} onClick={() => setShowMembers(true)}><UsersRound size={17} />{t("成员管理", "Members")}</button>
            </div>
          )}
          {!!club.admin && (
            <div hidden={showMembers}>
              <Settings key={JSON.stringify([club.id, club.name, club.code, club.memberLimit, club.joinOpen])} club={club} />
            </div>
          )}
          {(showMembers || !club.admin) && <Members club={club} />}
          <div className="club-exit">
            <button className="text-button danger-text" disabled={busy} onClick={leave}>{exit}</button>
          </div>
        </>
      ) : <Invitation club={club} />}
    </div>
  )
}
