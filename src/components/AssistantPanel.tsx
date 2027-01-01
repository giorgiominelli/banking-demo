import { useEffect, useRef, useState } from 'react'
import { SUGGESTIONS } from '../assistant'
import PrimaryAccountChecklist from './PrimaryAccountChecklist'

export default function AssistantPanel({ onAsk }: { onAsk: (text: string) => void }) {
  const [text, setText] = useState('')
  const [checklist, setChecklist] = useState(false)
  const openRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)
  // Back from the preview: return focus to the button that opened it.
  useEffect(() => {
    if (wasOpen.current && !checklist) openRef.current?.focus()
    wasOpen.current = checklist
  }, [checklist])
  const send = (e: React.FormEvent) => {
    e.preventDefault()
    onAsk(text)
    setText('')
  }
  if (checklist) return <PrimaryAccountChecklist onBack={() => setChecklist(false)} />
  return (
    <section className="assistant-panel" aria-labelledby="assistant-title">
      <h2 id="assistant-title"><span aria-hidden="true" className="spark">✦</span> What do you want to do today?</h2>
      <form className="assistant-form" onSubmit={send}>
        <input type="text" aria-label="Message to the assistant" placeholder="Write or dictate something" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
        <button type="submit" className="send-btn" aria-label="Send message"><span aria-hidden="true">➤</span></button>
      </form>
      <div className="chips" role="group" aria-label="Suggestions">
        {SUGGESTIONS.map((s) => (<button key={s} type="button" className="chip-btn" onClick={() => onAsk(s)}>{s}</button>))}
      </div>
      <div className="pa-promo">
        <div className="pa-promo-text">
          <span className="pa-eyebrow">Primary account</span>
          <strong className="pa-title">Make this your primary account</strong>
          <span className="muted">Connect your old account and see what still ties payroll, taxes, collections and direct debits to the old bank.</span>
        </div>
        <button ref={openRef} type="button" className="secondary" onClick={() => setChecklist(true)}>Start account switch</button>
      </div>
      <p className="muted">Demo assistant: replies are mock and no AI service is called.</p>
    </section>
  )
}
