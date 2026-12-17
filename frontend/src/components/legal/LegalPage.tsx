import { useEffect, useState } from 'react'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useMetaDescription } from '@/hooks/useMetaDescription'
import type { LegalDoc } from '@/content/legalContent'
import { cn } from '@/utils/cn'

/** Shared layout for Privacy and Terms: placeholder notice, sections, and a scroll-spy contents list on desktop. */
export default function LegalPage({ doc }: { doc: LegalDoc }) {
  useDocumentTitle(`${doc.title} — CropCare`)
  useMetaDescription(doc.description)
  const [active, setActive] = useState(doc.sections[0]?.id ?? '')

  // Scroll-spy: the first section currently inside the reading band is the active one.
  useEffect(() => {
    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id)
          else visible.delete(entry.target.id)
        }
        const first = doc.sections.find((section) => visible.has(section.id))
        if (first) setActive(first.id)
      },
      { rootMargin: '-96px 0px -60% 0px' },
    )
    for (const section of doc.sections) {
      const el = document.getElementById(section.id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [doc])

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">{doc.title}</h1>
        <p className="text-sm text-ink-muted">{doc.updated}</p>
      </div>
      <p role="note" className="rounded-lg border border-warning-500 bg-warning-50 px-4 py-3 text-sm font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-500">
        PLACEHOLDER — review before launch. This text is a draft for a student prototype and is not legal advice.
      </p>

      <div className="lg:grid lg:grid-cols-legal lg:gap-10">
        <nav aria-label="Table of contents" className="hidden lg:block">
          <div className="sticky top-24">
            <p className="mb-2 text-sm font-semibold">On this page</p>
            <ul className="space-y-1 border-l border-line">
              {doc.sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    aria-current={active === section.id ? 'location' : undefined}
                    className={cn(
                      '-ml-px block border-l-2 py-1.5 pl-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                      active === section.id ? 'border-primary-600 font-medium text-ink' : 'border-transparent text-ink-muted hover:text-ink',
                    )}
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="space-y-8">
          {doc.sections.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-heading`} className="scroll-mt-24 space-y-2">
              <h2 id={`${section.id}-heading`} className="text-lg font-semibold">
                {section.title}
              </h2>
              {section.paragraphs.map((text) => (
                <p key={text} className="text-ink-muted">
                  {text}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
