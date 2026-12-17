import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Check, ChevronDown, Info, Search, type LucideIcon } from 'lucide-react'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'link' | 'ghost'; icon?: LucideIcon }
export function Button({ variant = 'outline', icon: Icon, children, className, ...rest }: ButtonProps) {
  return (
    <button type="button" className={cx('btn', `btn-${variant}`, className)} {...rest}>
      {Icon && <Icon size={14} aria-hidden />}
      {children}
    </button>
  )
}

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { icon: LucideIcon; label: string; tone?: 'default' | 'accent'; size?: number }
export function IconButton({ icon: Icon, label, tone = 'default', size = 16, className, ...rest }: IconButtonProps) {
  return (
    <button type="button" aria-label={label} title={label} className={cx('icon-btn', tone === 'accent' && 'is-accent', className)} {...rest}>
      <Icon size={size} aria-hidden />
    </button>
  )
}

type SelectProps<T extends string> = { value: T; options: readonly T[]; onChange?: (v: T) => void; label: string; /** Text on the trigger when it differs from the value, e.g. "Environments (1/10)". */ display?: string; variant?: 'chip' | 'field' }
/** Dropdown used everywhere: grey chip in chart headers, bordered field in toolbars. */
export function Select<T extends string>({ value, options, onChange, label, display, variant = 'chip' }: SelectProps<T>) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', away)
    root.current?.querySelector<HTMLElement>('[aria-selected=true]')?.focus()
    return () => document.removeEventListener('pointerdown', away)
  }, [open])
  const close = () => { setOpen(false); root.current?.querySelector('button')?.focus() }
  const move = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && open) { e.stopPropagation(); close() }
    if (!open || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return
    e.preventDefault()
    const items = [...root.current!.querySelectorAll<HTMLElement>('[role=option]')]
    const i = items.indexOf(document.activeElement as HTMLElement)
    items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
  }
  return (
    <div className="select" ref={root} onKeyDown={move}>
      <button type="button" className={cx('select-trigger', `is-${variant}`)} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} aria-label={`${label}: ${value}`} onClick={() => setOpen(!open)}>
        {display ?? value}<ChevronDown size={14} aria-hidden />
      </button>
      {open && (
        <div className="menu" role="listbox" id={id} aria-label={label}>
          {options.map(o => (
            <button type="button" role="option" key={o} aria-selected={o === value} onClick={() => { onChange?.(o); close() }}>
              {o}{o === value && <Check size={14} aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

type SearchProps = { value: string; onChange: (v: string) => void; placeholder: string; width?: number | string }
export function SearchInput({ value, onChange, placeholder, width }: SearchProps) {
  return (
    <label className="search" style={{ width }}>
      <Search size={14} aria-hidden />
      <input type="search" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </label>
  )
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="switch" disabled={disabled} onClick={() => onChange(!checked)}>
      <span className="switch-track" aria-hidden /> {label}
    </button>
  )
}

type Segment<T extends string> = { value: T; icon?: LucideIcon }
export function SegmentedControl<T extends string>({ value, segments, onChange, label, iconOnly }: { value: T; segments: Segment<T>[]; onChange: (v: T) => void; label: string; iconOnly?: boolean }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {segments.map(({ value: v, icon: Icon }) => (
        <button type="button" key={v} aria-label={v} aria-pressed={v === value} onClick={() => onChange(v)}>
          {Icon && <Icon size={14} aria-hidden />}{!iconOnly && v}
        </button>
      ))}
    </div>
  )
}

/** Title with an optional icon and info mark. */
export function Title({ icon: Icon, info, children }: { icon?: LucideIcon; info?: boolean; children: ReactNode }) {
  return (
    <span className="title">
      {Icon && <Icon size={14} aria-hidden />}{children}{info && <Info size={14} className="info" aria-hidden />}
    </span>
  )
}
