import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { Check, ChevronDown, type LucideIcon } from "lucide-react"

type Choice = { value: string; label: string; icon?: LucideIcon }

export function FilterMenu({ label, choices, value, onChange }: {
  label: string
  choices: Choice[]
  value: string
  onChange: (value: string) => void
}) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [side, setSide] = useState<"above" | "below" | null>(null)
  const current = choices.find(choice => choice.value === value) || choices[0]
  const Icon = current.icon

  function open() {
    const rect = trigger.current!.getBoundingClientRect()
    const below = window.innerHeight - rect.bottom
    setSide(below < 44 * choices.length + 36 && rect.top > below ? "above" : "below")
  }

  function close() {
    setSide(null)
    trigger.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!side) return
    root.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus({ preventScroll: true })
    function dismiss(event: Event) {
      if (!root.current?.contains(event.target as Node)) setSide(null)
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
      default: return
    }
    event.preventDefault()
    buttons[next].focus()
  }

  return (
    <div className="filter-menu" ref={root}>
      <button type="button" className="sort" ref={trigger} aria-haspopup="menu"
        aria-expanded={!!side} aria-controls={side ? id : undefined} aria-label={label + " · " + current.label}
        onClick={() => side ? close() : open()}
        onKeyDown={event => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault()
            open()
          }
        }}
      >
        {Icon && <Icon size={17} />}
        {current.label}
        <ChevronDown className="menu-caret" size={15} />
      </button>
      {side && (
        <div className="filter-options" id={id} data-side={side} role="menu" aria-label={label} onKeyDown={navigate}>
          {choices.map(({ value, label, icon: OptionIcon }) => (
            <button key={value} type="button" role="menuitemradio" tabIndex={-1}
              aria-checked={value === current.value}
              onClick={() => { onChange(value); close() }}
            >
              {OptionIcon && <OptionIcon size={17} />}
              {label}
              {value === current.value && <Check className="menu-check" size={17} strokeWidth={2.8} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
