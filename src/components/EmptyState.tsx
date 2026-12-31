// One empty state for every list and table: a short title and one line of help.
export default function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      <p className="muted">{hint}</p>
    </div>
  )
}
