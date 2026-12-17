import { useState, type FormEvent, type ReactNode } from 'react'

/* Simple password screen for the shared preview link. Not real security: the code is public.
   Only the SHA-256 hash of the password is stored here. */
const HASH = '21e9939e8ad45b5205c413084ea2a8ac8da919e7c964de4fe280b1039cf9b46d'
const KEY = 'apm-preview-unlocked'

async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
}

export function PasswordGate({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(() => !import.meta.env.PROD || localStorage.getItem(KEY) === HASH)
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(false)

  if (open) return <>{children}</>

  async function submit(e: FormEvent) {
    e.preventDefault()
    if ((await sha256(value)) === HASH) {
      localStorage.setItem(KEY, HASH)
      setOpen(true)
    } else {
      setWrong(true)
    }
  }

  return (
    <div className="gate">
      <form className="gate-card" onSubmit={submit}>
        <strong>This prototype is password protected</strong>
        <input
          type="password"
          className="gate-input"
          placeholder="Password"
          autoFocus
          value={value}
          onChange={e => { setValue(e.target.value); setWrong(false) }}
          aria-invalid={wrong}
        />
        {wrong && <small className="gate-error">Wrong password. Try again.</small>}
        <button type="submit" className="btn btn-primary" disabled={!value}>Open prototype</button>
      </form>
    </div>
  )
}
