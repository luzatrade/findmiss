import { webPageJsonLd } from '../../lib/seo'

const jsonLd = webPageJsonLd({
  title: 'Informativa Privacy',
  description:
    'Privacy Policy Findmiss: titolare del trattamento, basi giuridiche, diritti GDPR, log di sicurezza e contatti DSA.',
  path: '/privacy-policy',
})

export default function PrivacyPolicyLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  )
}