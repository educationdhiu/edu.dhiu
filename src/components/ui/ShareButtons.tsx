import { Check, Link2, Mail, MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ShareButtonsProps {
  title: string;
  summary?: string;
  label?: string;
  className?: string;
}

export function ShareButtons({
  title,
  summary,
  label = 'Share',
  className = '',
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const [currentUrl, setCurrentUrl] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentUrl(window.location.href);
    }
  }, [title]);

  const handleCopy = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : currentUrl;
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via temporary input for restricted contexts
      const el = document.createElement('textarea');
      el.value = url;
      el.setAttribute('readonly', '');
      el.style.position = 'absolute';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const shareText = summary ? `${title} — ${summary}` : title;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${currentUrl}`)}`;
  const emailHref = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(
    `${shareText}\n\n${currentUrl}`,
  )}`;

  const buttonClass =
    'inline-flex items-center gap-1.5 rounded-sm border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary';

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="mr-1 text-xs font-medium tracking-[0.06em] uppercase text-muted">
        {label}
      </span>

      <button
        type="button"
        onClick={handleCopy}
        className={buttonClass}
        aria-live="polite"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Link copied</span>
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span>Copy link</span>
          </>
        )}
      </button>

      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass}
        aria-label={`Share "${title}" on WhatsApp`}
      >
        <MessageCircle className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
        <span>WhatsApp</span>
      </a>

      <a
        href={emailHref}
        className={buttonClass}
        aria-label={`Share "${title}" by email`}
      >
        <Mail className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
        <span>Email</span>
      </a>
    </div>
  );
}
