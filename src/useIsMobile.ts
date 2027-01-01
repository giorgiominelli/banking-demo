import { useEffect, useState } from 'react'

export const MOBILE_QUERY = '(max-width: 768px)'

// True at the mobile breakpoint. Without matchMedia (tests, very old browsers) it is false, i.e. the desktop layout.
export function useIsMobile(): boolean {
  const mq = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(MOBILE_QUERY) : null)
  const [mobile, setMobile] = useState(() => mq()?.matches ?? false)
  useEffect(() => {
    const m = mq()
    if (!m) return
    const on = () => setMobile(m.matches)
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return mobile
}
