import type { ReactNode } from 'react';
import { ThemeEyebrow } from './ThemeMark';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  as?: 'h1' | 'h2' | 'h3';
  dark?: boolean;
  action?: ReactNode;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  as: HeadingTag = 'h2',
  dark = false,
  action,
  className = '',
}: SectionHeadingProps) {
  const isCentered = align === 'center';
  const headingSize =
    HeadingTag === 'h1'
      ? 'text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.12]'
      : HeadingTag === 'h2'
        ? 'text-2xl sm:text-3xl lg:text-[2.15rem] leading-[1.18]'
        : 'text-xl sm:text-2xl leading-[1.25]';

  return (
    <div
      className={`flex flex-col gap-4 ${
        isCentered
          ? 'items-center text-center'
          : 'sm:flex-row sm:items-end sm:justify-between'
      } ${className}`}
    >
      <div className="max-w-2xl">
        {eyebrow ? (
          <div className="mb-3">
            <ThemeEyebrow label={eyebrow} dark={dark} centered={isCentered} />
          </div>
        ) : null}
        <HeadingTag
          className={`font-serif font-bold tracking-[-0.02em] ${
            dark ? 'text-sand-soft' : 'text-primary'
          } ${headingSize}`}
        >
          {title}
        </HeadingTag>
        {description ? (
          <p
            className={`mt-3 text-sm sm:text-base leading-relaxed ${
              dark ? 'text-sand/85' : 'text-muted'
            }`}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action && !isCentered ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
