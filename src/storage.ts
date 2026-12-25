/** localStorage may be missing or full (private browsing): carry on without it. */
const attempt = <T,>(f: () => T): T | null => {
  try {
    return f()
  } catch {
    return null
  }
}

export const storage = {
  get: (key: string) => attempt(() => localStorage.getItem(key)),
  set: (key: string, value: string) => void attempt(() => localStorage.setItem(key, value)),
  remove: (key: string) => void attempt(() => localStorage.removeItem(key)),
}
