import { Fragment } from 'react';

interface HighlightTextProps {
  text: string;
  highlightedWords?: string[];
  highlightClassName?: string;
}

/**
 * Renders editorial headings with matching highlight phrases styled cleanly in the theme accent.
 */
export function HighlightText({
  text,
  highlightedWords = [],
  highlightClassName = 'not-italic text-primary',
}: HighlightTextProps) {
  if (!text || highlightedWords.length === 0) {
    return <>{text}</>;
  }

  const phrases = highlightedWords
    .map((phrase) => phrase.trim())
    .filter((phrase) => phrase.length > 0);

  if (phrases.length === 0) {
    return <>{text}</>;
  }

  const escaped = phrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = phrases.some((p) => p.toLowerCase() === part.toLowerCase());
        if (isMatch) {
          return (
            <em key={idx} className={highlightClassName}>
              {part}
            </em>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}
