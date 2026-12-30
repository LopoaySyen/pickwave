import { useLocale, countOf } from "./locale"
import { useState } from "react"
import { Check, ListChecks, Pencil, UsersRound } from "lucide-react"
import type { Board, Distribution, Entry, Pick } from "@/lib/shows"
import { errorText, useCinema } from "./store"
import { Poster } from "./Artwork"

export function distributionFor(data: Board, pick?: Pick, currentGroup?: string): Distribution {
  if (!pick) return { scope: "all", groups: currentGroup ? [currentGroup] : [] }
  return {
    scope: pick.scope,
    groups: data.shares.filter((s) => s.id === pick.id && s.name === data.user?.name).map((s) => s.club),
  }
}

export function distributionMessage(value: Distribution, total: number, en: boolean) {
  if (en) {
    if (value.scope === "all") return total ? "Shared with all groups" : "Will share when you join a group"
    return value.groups.length ? "Shared with " + countOf(value.groups.length, "group") : "Not shared with groups"
  }
  if (value.scope === "all") return total ? "已同步到全部 " + total + " 个群组" : "加入群组后自动同步"
  return value.groups.length ? "已同步到指定的 " + value.groups.length + " 个群组" : "未同步到群组"
}

export function GroupSelector({
  value,
  onChange,
}: {
  value: Distribution
  onChange: (value: Distribution) => void
}) {
  const { t } = useLocale()
  const {
    data: { clubs },
  } = useCinema()
  const { scope, groups } = value
  const all = scope === "all"
  const count = groups.length
  const selectedAll = clubs.length > 0 && count === clubs.length
  function toggle(id: string) {
    onChange({
      scope: "selected",
      groups: groups.includes(id) ? groups.filter((g) => g !== id) : [...groups, id],
    })
  }
  return (
    <fieldset className="field sync-field">
      <legend>{t("同步范围", "Share with")}</legend>
      <div className="scope-switch">
        <button type="button" aria-pressed={all} onClick={() => onChange({ ...value, scope: "all" })}>
          <UsersRound size={17} />
          {t("所有群组", "All groups")}{clubs.length > 0 && <span>{clubs.length}</span>}
        </button>
        <button type="button" aria-pressed={!all} onClick={() => onChange({ ...value, scope: "selected" })}>
          <ListChecks size={18} />
          {t("指定群组", "Selected")}{!all && <span>{count}</span>}
        </button>
      </div>
      {all ? (
        <p className="scope-tip">
          {clubs.length
            ? t("以后加入或创建的群组也会自动同步。", "Groups you join or create later will get this pick too.")
            : t("目前还没有群组。加入或创建群组后，这条推荐会自动同步。", "No groups yet. This pick will be shared automatically when you join or create one.")}
        </p>
      ) : (
        <>
          {clubs.length > 0 && (
            <div className="choose-clubs" role="group" aria-label={t("选择要同步的群组", "Choose groups")}>
              {clubs.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  aria-pressed={groups.includes(c.id)}
                  onClick={() => toggle(c.id)}
                >
                  {groups.includes(c.id) && <Check size={15} />}
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          )}
          <div className="scope-foot">
            <p className="scope-tip" aria-live="polite">
              {!clubs.length
                ? t("还没有可选的群组。加入后可以回来选择。", "Join a group first, then come back to select it.")
                : count
                  ? t("仅限勾选的群，以后加入的群不会收到。", "Only the groups you select will get this pick. Future groups won’t.")
                  : t("未选择群组，暂不同步到任何群。", "No groups selected. This pick won’t be shared with any group.")}
            </p>
            {clubs.length > 1 && (
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  onChange({ scope: "selected", groups: selectedAll ? [] : clubs.map((c) => c.id) })
                }
              >
                {selectedAll ? t("清空", "Clear") : t("全选", "Select all")}
              </button>
            )}
          </div>
        </>
      )}
    </fieldset>
  )
}

export function EditGroupButton({ show, pick }: { show: Entry; pick: Pick }) {
  const { t, en } = useLocale()
  const { data, open } = useCinema()
  const { scope, groups } = distributionFor(data, pick)
  const names =
    scope === "selected" ? data.clubs.filter((c) => groups.includes(c.id)).map((c) => c.name) : []
  const caption =
    scope === "all"
      ? t("所有群组", "All groups")
      : names.length === 1
        ? t("仅 ", "Only ") + names[0]
        : names.length
          ? en ? countOf(names.length, "group") : "指定 " + names.length + " 个群组"
          : t("暂未同步", "No groups")
  return (
    <button
      className="edit-groups"
      type="button"
      onClick={() => open({ type: "sharing", show })}
      title={names.length ? t("编辑推荐群组 · ", "Edit groups · ") + names.join(t("、", ", ")) : t("编辑推荐群组", "Edit groups")}
      aria-label={t("编辑《", "Edit groups for “") + show.title + t("》的推荐群组，当前", "”. Currently shared with: ") + caption}
    >
      <UsersRound size={15} />
      <span>{caption}</span>
      <Pencil size={14} />
    </button>
  )
}

export function Sharing({ show }: { show: Entry }) {
  const { t, en, feedback, showInfo } = useLocale()
  const { data, busy, close, message, update } = useCinema()
  const pick = data.picks.find((p) => p.id === show.id)
  const [value, setValue] = useState(() => distributionFor(data, pick))
  const [error, setError] = useState("")
  if (!pick) return <h2 id="dialog-title">{t("这条推荐已撤回", "This pick was removed")}</h2>
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault()
        setError("")
        try {
          const result = await update("sharing", { id: show.id, ...value })
          close()
          message(distributionMessage(value, result.data.clubs.length, en))
        } catch (err) {
          setError(feedback(errorText(err)))
        }
      }}
    >
      <h2 id="dialog-title">{t("编辑推荐群组", "Edit groups")}</h2>
      <div className={"chosen" + (show.kind === "自媒体" ? " chosen-video" : "")}>
        <Poster show={show} priority />
        <div>
          <h3>{show.title}</h3>
          <p>{showInfo(show)}</p>
        </div>
      </div>
      <GroupSelector value={value} onChange={setValue} />
      <p className="help">{t("群友会看到你的昵称、推荐语和群内链接。修改群组不会改变公开榜的票数或推荐语设置。", "Group members can see your name, note and group link. Changing groups won’t affect public votes or note visibility.")}</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button type="button" className="btn soft" onClick={close} disabled={busy}>
          {t("取消", "Cancel")}
        </button>
        <button type="submit" className="btn dark" disabled={busy}>
          {busy ? t("保存中…", "Saving…") : t("保存修改", "Save changes")}
        </button>
      </div>
    </form>
  )
}
