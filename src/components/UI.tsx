import { Inbox } from 'lucide-react'

export function PageTitle({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="page-title">
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  )
}
export function EmptyState({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="card empty">
      <Inbox />
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  )
}
