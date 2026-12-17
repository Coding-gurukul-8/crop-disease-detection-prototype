export default function Kbd({ children }: { children: string }) {
  return <kbd className="rounded border border-line-strong bg-surface-muted px-1.5 py-0.5 text-xs font-medium text-ink-muted">{children}</kbd>
}
