import Link from 'next/link'
import { faqJsonLd } from '../../lib/seo'
import { LEGAL_CONTACT_EMAIL, LEGAL_PAGES, TERMS_VERSION } from '../../lib/legal'
import { FAQ_SECTIONS, SITE_FAQ } from '../../lib/siteFaq'

export default function FaqPage() {
  const jsonLd = faqJsonLd(SITE_FAQ)

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      ) : null}
      <div className="min-h-screen bg-[#FAFAFA] pb-24">
        <header className="sticky top-0 bg-white/95 backdrop-blur-lg border-b border-gray-200 z-20 shadow-sm">
          <div className="max-w-3xl mx-auto px-4 py-4">
            <Link href="/menu" className="text-sm text-gray-500 hover:text-pink-600">
              ← Menu
            </Link>
            <h1 className="text-xl font-bold text-gray-900 mt-2">Domande frequenti</h1>
            <p className="text-sm text-gray-600 mt-1">
              Regole, sicurezza e funzionamento di Findmiss — Termini v{TERMS_VERSION} (hosting
              passivo DSA).
            </p>
          </div>
        </header>
        <main className="max-w-3xl mx-auto px-4 py-6 space-y-8">
          {FAQ_SECTIONS.map((section) => (
            <section key={section.id} aria-labelledby={`faq-${section.id}`}>
              <h2
                id={`faq-${section.id}`}
                className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3 px-1"
              >
                {section.title}
              </h2>
              <div className="space-y-4">
                {section.items.map((item) => (
                  <article
                    key={item.question}
                    className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm"
                  >
                    <h3 className="text-base font-semibold text-gray-900 mb-2">{item.question}</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">{item.answer}</p>
                  </article>
                ))}
              </div>
            </section>
          ))}

          <p className="text-sm text-gray-500 pt-2 border-t border-gray-200">
            Documenti e assistenza:{' '}
            <Link href={LEGAL_PAGES.terms} className="text-pink-600 hover:underline">
              Termini e Condizioni
            </Link>
            ,{' '}
            <Link href={LEGAL_PAGES.privacy} className="text-pink-600 hover:underline">
              Privacy Policy
            </Link>
            ,{' '}
            <Link href="/sicurezza" className="text-pink-600 hover:underline">
              Sicurezza
            </Link>
            ,{' '}
            <Link href={LEGAL_PAGES.contentCompliance} className="text-pink-600 hover:underline">
              Conformità contenuti
            </Link>
            . Contatto DSA:{' '}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
              {LEGAL_CONTACT_EMAIL}
            </a>
            . Anche:{' '}
            <Link href="/come-funziona" className="text-pink-600 hover:underline">
              Come funziona
            </Link>
            .
          </p>
        </main>
      </div>
    </>
  )
}