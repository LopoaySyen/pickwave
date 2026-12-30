import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { Check, ChevronDown, LockKeyhole } from "lucide-react"

type Choice = { value: string; label: string; icon: ReactNode }

export function FilterMenu({ label, choices, value, onChange, field = false, disabled = false }: {
  label: string
  choices: Choice[]
  value: string
  onChange: (value: string) => void
  field?: boolean
  disabled?: boolean
}) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [menu, setMenu] = useState<{ side: "above" | "below"; height: number } | null>(null)
  const side = !disabled && menu?.side
  const current = choices.find(choice => choice.value === value) || choices[0]

  function open() {
    const rect = trigger.current!.getBoundingClientRect()
    const dialog = trigger.current!.closest("dialog")?.getBoundingClientRect()
    const below = (dialog?.bottom ?? window.innerHeight) - rect.bottom
    const above = rect.top - (dialog?.top ?? 0)
    const up = below < Math.min(46 * choices.length + 24, 300) && above > below
    setMenu({ side: up ? "above" : "below", height: Math.min(286, (up ? above : below) - 10) })
  }

  function close() {
    setMenu(null)
    trigger.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!side) return
    const selected = root.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')
    selected?.focus({ preventScroll: true })
    if (selected?.parentElement) {
      const list = selected.parentElement
      list.scrollTop = selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2
    }
    function dismiss(event: Event) {
      if (!root.current?.contains(event.target as Node)) setMenu(null)
    }
    document.addEventListener("pointerdown", dismiss)
    document.addEventListener("focusin", dismiss)
    return () => {
      document.removeEventListener("pointerdown", dismiss)
      document.removeEventListener("focusin", dismiss)
    }
  }, [side])

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault()
      close()
      return
    }
    const buttons = Array.from(event.currentTarget.querySelectorAll("button"))
    const index = buttons.indexOf(event.target as HTMLButtonElement)
    let next: number
    switch (event.key) {
      case "ArrowDown": next = (index + 1) % buttons.length; break
      case "ArrowUp": next = (index + buttons.length - 1) % buttons.length; break
      case "Home": next = 0; break
      case "End": next = buttons.length - 1; break
      default: {
        if (event.key.length !== 1 || !event.key.trim() || event.ctrlKey || event.metaKey || event.altKey) return
        const offset = buttons.slice(index + 1).concat(buttons.slice(0, index + 1))
          .find(button => button.textContent?.toLowerCase().startsWith(event.key.toLowerCase()))
        offset?.focus()
        return
      }
    }
    event.preventDefault()
    buttons[next].focus()
  }

  const control = (
    <div className="filter-menu" data-side={side || undefined} data-filtered={!field && value !== choices[0].value} ref={root}>
      <button type="button" className="sort" id={id + "-trigger"} ref={trigger} aria-haspopup="menu" disabled={disabled}
        aria-expanded={!!side} aria-controls={side ? id : undefined} aria-label={label + " · " + current.label}
        onClick={() => side ? close() : open()}
        onKeyDown={event => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault()
            open()
          }
        }}
      >
        {side && !field ? choices[0].icon : current.icon}
        <span>{side && !field ? label : current.label}</span>
        {disabled ? <LockKeyhole className="menu-caret" size={14} /> : <ChevronDown className="menu-caret" size={15} />}
      </button>
      {menu && side && (
        <div className="filter-options" id={id} role="menu" aria-label={label} onKeyDown={navigate}
          style={{ maxHeight: menu.height }}>
          {choices.map(({ value, label, icon }) => (
            <button key={value} type="button" role="menuitemradio" tabIndex={-1}
              aria-checked={value === current.value}
              onClick={() => { onChange(value); close() }}
            >
              {icon}{label}
              {value === current.value && <Check className="menu-check" size={15} strokeWidth={2.8} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
  return field ? (
    <div className="field menu-field">
      <label htmlFor={id + "-trigger"}>{label}</label>
      {control}
    </div>
  ) : control
}
