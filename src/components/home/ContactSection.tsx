import { ArrowUpRight, CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { sanitizeUrl } from '../../lib/format';
import { checkMessageRateLimit, createContactMessage } from '../../services';
import type { HomeContent, SiteSettings } from '../../types';
import {
  Button,
  ButtonAnchor,
  Card,
  Container,
  HighlightText,
  Input,
  ScrollReveal,
  Textarea,
  ThemeEyebrow,
} from '../ui';

interface ContactSectionProps {
  contact: HomeContent['contact'];
  settings: SiteSettings;
}

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
  honeypot: string;
}

const INITIAL_FORM: FormState = {
  name: '',
  email: '',
  subject: '',
  message: '',
  honeypot: '',
};

export function ContactSection({ contact, settings }: ContactSectionProps) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const universityWebsite =
    sanitizeUrl(settings.socialLinks?.website, {
      allowRelative: false,
      allowMailto: false,
      allowHash: false,
    }) || 'https://www.dhiu.in';
  const safeMapLink = sanitizeUrl(settings.mapLink, {
    allowRelative: false,
    allowMailto: false,
    allowHash: false,
  });
  const safeCtaHref =
    sanitizeUrl(contact.ctaHref, { allowRelative: true, allowMailto: true, allowHash: true }) ||
    `mailto:${settings.contactEmail}`;

  const validateFields = (): boolean => {
    const errors: Partial<Record<keyof FormState, string>> = {};
    if (form.name.trim().length < 2) {
      errors.name = 'Please enter your full name.';
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (form.subject.trim().length < 2) {
      errors.subject = 'Please include a brief subject.';
    }
    if (form.message.trim().length < 10) {
      errors.message = 'Please write at least 10 characters so we can assist you.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (form.honeypot.trim().length > 0) {
      setSubmitted(true);
      setForm(INITIAL_FORM);
      return;
    }

    if (!validateFields()) {
      return;
    }

    const rate = checkMessageRateLimit();
    if (!rate.allowed) {
      setSubmitError(
        `Please wait ${rate.waitSeconds} seconds before sending another enquiry.`,
      );
      return;
    }

    setSubmitting(true);
    try {
      await createContactMessage({
        name: form.name,
        email: form.email,
        subject: form.subject,
        message: form.message,
      });
      setSubmitted(true);
      setForm(INITIAL_FORM);
      setFieldErrors({});
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Unable to send your enquiry right now. Please try emailing the department directly.';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="scroll-mt-20 bg-bg py-16 sm:py-24"
    >
      <Container>
        <ScrollReveal>
          {/* Top split: Contact invitation & details (left) + Forest-Green Institutional Card (right) */}
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="flex flex-col justify-between lg:col-span-7">
              <div>
                {contact.eyebrow ? <ThemeEyebrow label={contact.eyebrow} /> : null}
                <h2
                  id="contact-heading"
                  className="mt-3 font-serif text-3xl font-bold leading-[1.15] tracking-[-0.025em] text-ink sm:text-4xl"
                >
                  <HighlightText
                    text={contact.heading}
                    highlightedWords={contact.highlightedWords}
                  />
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
                  {contact.description}
                </p>

                <dl className="mt-7 space-y-3.5 text-sm text-ink">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-accent">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="pt-1">
                      <dt className="sr-only">Address</dt>
                      <dd className="leading-relaxed text-muted">{settings.address}</dd>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-accent">
                      <Mail className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <dt className="sr-only">Official Email</dt>
                      <dd>
                        <a
                          href={`mailto:${settings.contactEmail}`}
                          className="font-medium text-ink transition-colors hover:text-primary"
                        >
                          {settings.contactEmail}
                        </a>
                      </dd>
                    </div>
                  </div>
                  {settings.phone ? (
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-accent">
                        <Phone className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <dt className="sr-only">Telephone</dt>
                        <dd className="font-medium tabular-nums text-muted">
                          <a
                            href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                            className="transition-colors hover:text-primary"
                          >
                            {settings.phone}
                          </a>
                        </dd>
                      </div>
                    </div>
                  ) : null}
                </dl>

                {contact.officeHours ? (
                  <p className="mt-5 text-xs text-muted">
                    <span className="font-semibold text-ink">Office Hours:</span>{' '}
                    {contact.officeHours}
                  </p>
                ) : null}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <ButtonAnchor
                  href={universityWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="primary"
                  size="md"
                >
                  <span>{contact.websiteLabel || 'Visit University Website'}</span>
                  <ArrowUpRight className="h-4 w-4 text-accent" aria-hidden="true" />
                </ButtonAnchor>

                <ButtonAnchor href={safeCtaHref} variant="outline" size="md">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{contact.ctaLabel || 'Send Email'}</span>
                </ButtonAnchor>
              </div>
            </div>

            {/* Right: Deep Forest-Green Institutional Department Card */}
            <div className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-2xl bg-primary p-7 text-white shadow-[var(--shadow-elevated)] sm:p-8">
                <div>
                  <div className="flex items-center gap-3.5">
                    {settings.logo && !logoFailed ? (
                      <img
                        src={settings.logo}
                        alt={settings.departmentName}
                        referrerPolicy="no-referrer"
                        onError={() => setLogoFailed(true)}
                        className="h-12 w-12 shrink-0 rounded-full bg-accent p-1.5 object-contain"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-primary"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-6 w-6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M5 20V11.5C5 7.4 8.2 4.5 12 3C15.8 4.5 19 7.4 19 11.5V20" />
                          <path d="M9 20V13.2C9 11.2 10.3 9.7 12 9C13.7 9.7 15 11.2 15 13.2V20" />
                          <path d="M3 20H21" />
                        </svg>
                      </span>
                    )}
                    <div>
                      <p className="font-sans text-xs font-semibold text-accent">
                        {settings.universityName}
                      </p>
                      <h3 className="mt-0.5 font-serif text-lg font-bold leading-snug text-white">
                        {settings.departmentName}
                      </h3>
                    </div>
                  </div>

                  <p className="mt-5 border-t border-white/15 pt-5 text-sm leading-relaxed text-white/80">
                    {settings.tagline}
                  </p>

                  <p className="mt-4 text-xs leading-relaxed text-white/75">
                    <span className="font-semibold text-white">Location:</span> {settings.address}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-5 text-xs font-semibold">
                  <a
                    href={universityWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-accent transition-colors hover:text-white"
                  >
                    <span>{universityWebsite.replace(/^https?:\/\//, '')}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  {safeMapLink ? (
                    <a
                      href={safeMapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white/75 transition-colors hover:text-accent"
                    >
                      Campus Map
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {/* Enquiry Message Form saving to Firestore /messages */}
          <Card padding="lg" className="mt-10 bg-surface">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <ThemeEyebrow label="Direct Correspondence" />
                <h3 className="mt-3 font-serif text-2xl font-bold text-ink">
                  Write to the Department
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">
                  Messages submitted here are delivered securely to the departmental administration
                  for review and response.
                </p>
              </div>

              <div className="lg:col-span-8">
                {submitted ? (
                  <div
                    role="status"
                    className="rounded-2xl border border-primary/20 bg-primary-soft p-6"
                  >
                    <div className="flex items-start gap-3">
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      <div>
                        <h4 className="font-serif text-lg font-bold text-ink">
                          Enquiry received
                        </h4>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                          Thank you for contacting the {settings.departmentName}. Your message has
                          been recorded for review by the department office.
                        </p>
                        <div className="mt-4">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSubmitted(false)}
                          >
                            Send another message
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <div className="sr-only" aria-hidden="true">
                      <label htmlFor="contact-website-hp">Leave this field empty</label>
                      <input
                        id="contact-website-hp"
                        name="website"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={form.honeypot}
                        onChange={(e) => setForm((prev) => ({ ...prev, honeypot: e.target.value }))}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Input
                        label="Full Name"
                        required
                        maxLength={120}
                        placeholder="Your name"
                        value={form.name}
                        error={fieldErrors.name}
                        onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                      />
                      <Input
                        label="Email Address"
                        type="email"
                        required
                        maxLength={160}
                        placeholder="you@institution.edu"
                        value={form.email}
                        error={fieldErrors.email}
                        onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                      />
                    </div>

                    <Input
                      label="Subject"
                      required
                      maxLength={180}
                      placeholder="Curriculum enquiry, colloquium, or research collaboration"
                      value={form.subject}
                      error={fieldErrors.subject}
                      onChange={(e) => setForm((prev) => ({ ...prev, subject: e.target.value }))}
                    />

                    <Textarea
                      label="Message"
                      required
                      rows={4}
                      maxLength={4000}
                      placeholder="Write your enquiry or correspondence..."
                      value={form.message}
                      error={fieldErrors.message}
                      onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
                    />

                    {submitError ? (
                      <p role="alert" className="text-xs font-medium text-danger">
                        {submitError}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <p className="text-xs text-muted">
                        All fields are required. Your contact details are visible only to department
                        administrators.
                      </p>
                      <Button type="submit" variant="primary" size="md" loading={submitting}>
                        <Send className="h-4 w-4 text-accent" aria-hidden="true" />
                        <span>Send Message</span>
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </Card>
        </ScrollReveal>
      </Container>
    </section>
  );
}
