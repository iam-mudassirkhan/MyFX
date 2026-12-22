import { useState, type FormEvent } from 'react'
import { CompanyPageLayout } from '../components/company/CompanyPageLayout'
import { Section } from '../components/ui/Section'
import { SiteLink } from '../components/ui/SiteLink'
import { companyHeroes, contactTopics } from '../data/company'

export function ContactUsPage() {
  const [pending, setPending] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
  }

  return (
    <CompanyPageLayout hero={companyHeroes.contact} title="Contact us">
      <Section id="contact-foxnance" title="Contact Foxnance">
        <div className="company-contact-grid">
          <form id="contact-form" className="fx-card company-form" onSubmit={submit} onChange={() => setPending(false)}>
            <h3>Send an enquiry</h3>
            <label htmlFor="contact-name">Full name</label>
            <input id="contact-name" name="name" autoComplete="name" placeholder="Your name" required maxLength={120} />
            <label htmlFor="contact-email">Email address</label>
            <input id="contact-email" name="email" type="email" autoComplete="email" placeholder="name@example.com" required maxLength={254} />
            <label htmlFor="contact-message">Message</label>
            <textarea id="contact-message" name="message" placeholder="Tell us how we can help" required maxLength={3000} rows={3} />
            <button type="submit" className="fx-button fx-outline">Submit enquiry</button>
            {pending && <p className="company-form-status" role="status">Enquiry delivery is pending. Your message has not been sent.</p>}
          </form>
          <aside className="fx-card company-topics" aria-labelledby="contact-topics-title">
            <h3 id="contact-topics-title">How can we help?</h3>
            <ul>
              {contactTopics.map((topic) => (
                <li key={topic.label}><SiteLink href={topic.href}>{topic.label}</SiteLink></li>
              ))}
            </ul>
          </aside>
        </div>
      </Section>
    </CompanyPageLayout>
  )
}
