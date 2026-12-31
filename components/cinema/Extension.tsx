import { useEffect, useState } from "react"
import { ArrowRight, Copy, ExternalLink, Puzzle, X } from "lucide-react"
import { useLocale } from "./locale"
import { useCinema } from "./store"

const releases = "https://github.com/LopoaySyen/pickwave-extension/releases"

// Session cookies span tabs. Keep different Pickwave origins on one host independent.
function dismissalCookie() {
  return `pw_extension_dismissed_${location.protocol.slice(0, -1)}${location.port}=1`
}

export function ExtensionNotice() {
  const { t } = useLocale()
  const { open } = useCinema()
  const [visible, setVisible] = useState(false)
  const dismissLabel = t("本次会话不再提醒安装扩展", "Dismiss extension reminder for this session")
  useEffect(() => {
    const check = () => {
      let dismissed = false
      try { dismissed = document.cookie.split(/;\s*/).includes(dismissalCookie()) } catch { /* Cookies are optional. */ }
      // A connected extension cancels the probe without persisting a dismissal.
      const connected = !document.dispatchEvent(new Event("pickwave:probe", { cancelable: true }))
      setVisible(!dismissed && !connected)
    }
    document.addEventListener("pickwave:connection-change", check)
    window.addEventListener("focus", check)
    window.addEventListener("pageshow", check)
    check()
    return () => {
      document.removeEventListener("pickwave:connection-change", check)
      window.removeEventListener("focus", check)
      window.removeEventListener("pageshow", check)
    }
  }, [])

  function dismiss() {
    setVisible(false)
    try { document.cookie = dismissalCookie() + "; Path=/; SameSite=Lax" } catch { /* Cookies are optional. */ }
  }

  if (!visible) return null
  return (
    <aside className="extension-notice">
      <button className="extension-intro" onClick={() => open({ type: "extension" })}>
        <Puzzle size={22} fill="var(--gold)" aria-hidden="true" />
        <strong>{t("浏览器扩展", "Browser extension")}</strong>
        <span>{t("在视频页直接推荐给群友，还能自动标记看过。", "Share picks from a video page and mark them watched as you play.")}</span>
        <b>{t("安装指南", "Setup guide")} <ArrowRight size={16} aria-hidden="true" /></b>
      </button>
      <button className="extension-dismiss" onClick={dismiss} aria-label={dismissLabel} title={dismissLabel}>
        <X size={17} aria-hidden="true" />
      </button>
    </aside>
  )
}

export function ExtensionGuide() {
  const { t } = useLocale()
  const { message } = useCinema()
  const site = window.location.origin
  async function copySite() {
    try {
      await navigator.clipboard.writeText(site)
      message(t("已复制站点地址", "Site address copied"))
    } catch {
      message(t("请选中站点地址，手动复制。", "Select the site address and copy it manually."))
    }
  }
  return (
    <div className="stack extension-guide">
      <h2 id="dialog-title">{t("Pickwave 浏览器扩展", "Pickwave extension")}</h2>
      <p>{t("在电脑上用 Chrome 或 Edge 看视频时，点工具栏里的黑猫，就能快速推荐，且能自动记录已看项目。", "In Chrome or Edge on desktop, click the cat in your toolbar to share a video. The extension can also automatically mark videos as watched.")}</p>
      <a className="btn dark" href={releases} target="_blank" rel="noopener noreferrer">
        {t("前往 GitHub Releases", "View GitHub Releases")} <ExternalLink size={17} aria-hidden="true" />
      </a>
      <ol>
        <li>
          {t("在最新版本的 ", "Under ")}<strong>Assets</strong>{t(" 中选择 ", " in the latest release, choose ")}
          <code>pickwave-extension.zip</code>{t("。下载并解压后，保留这个文件夹。", ". Extract it and keep the folder in place.")}
        </li>
        <li>
          {t("在地址栏输入", "Open")} <code>edge://extensions</code> {t("或", "or")} <code>chrome://extensions</code>{t("，开启「开发者模式」。点击「加载已解压的扩展程序」，选择包含 ", ". Turn on Developer mode, click “Load unpacked” and select the folder containing ")}
          <code>manifest.json</code>{t(" 的文件夹。", ".")}
        </li>
        <li>
          {t("在同一浏览器登录本站，打开扩展，粘贴下方地址，点击「连接并保存」。", "Sign in to this site in the same browser profile. Open the extension, paste this address and click “Connect and save”.")}
          <div className="extension-address">
            <code>{site}</code>
            <button onClick={copySite}><Copy size={15} aria-hidden="true" />{t("复制地址", "Copy URL")}</button>
          </div>
        </li>
      </ol>
      <p className="help">{t("「自动标记看过」默认关闭，可以在扩展里按平台开启。扩展不会自动上传站点数据库中尚未有人推荐的条目。", "Auto-mark is off by default. You can enable it per platform. If nobody has recommended a video on this site, the extension won’t automatically upload its link.")}</p>
    </div>
  )
}
