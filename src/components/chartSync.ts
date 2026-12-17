import { useCallback, useState, useSyncExternalStore } from 'react'

/** Hovered position (0-1) per group. Charts in one group cover the same time range, so they point at the same moment. */
const positions = new Map<string, number>()
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }

export function useSyncedHover(group?: string) {
  const shared = useSyncExternalStore(subscribe, () => (group ? positions.get(group) ?? null : null))
  const [own, setOwn] = useState<number | null>(null)
  const set = useCallback((at: number | null) => {
    if (!group) return setOwn(at)
    if (at === null) positions.delete(group); else positions.set(group, at)
    listeners.forEach(fn => fn())
  }, [group])
  return [group ? shared : own, set] as const
}
