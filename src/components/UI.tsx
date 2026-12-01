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
  heading: Heading = 'h2',
}: {
  title: string
  description: string
  heading?: 'h1' | 'h2'
}) {
  return (
    <div className="card empty">
      <Inbox />
      <Heading>{title}</Heading>
      <p>{description}</p>
    </div>
  )
}
