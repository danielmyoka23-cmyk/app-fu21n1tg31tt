import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function RichText({
  text,
  tone = 'default',
}: {
  text: string;
  tone?: 'default' | 'overlay';
}) {
  const parts = text.split(/(\s+)/);
  const overlay = tone === 'overlay';
  const linkClass = overlay
    ? 'font-medium text-white underline decoration-white/40 hover:decoration-white'
    : 'font-medium text-primary hover:underline';

  return (
    <p
      className={cn(
        'whitespace-pre-wrap break-words text-[15px] leading-relaxed text-pretty',
        overlay ? 'text-white/90' : 'text-foreground',
      )}
    >
      {parts.map((part, index) => {
        if (/^#[a-zA-Z0-9_]+$/.test(part)) {
          return (
            <Link
              key={index}
              to={`/search?q=${encodeURIComponent(part.slice(1))}&type=hashtag`}
              className={linkClass}
            >
              {part}
            </Link>
          );
        }
        if (/^@[a-zA-Z0-9_]{3,30}$/.test(part)) {
          return (
            <Link key={index} to={`/u/${part.slice(1)}`} className={linkClass}>
              {part}
            </Link>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </p>
  );
}

export function PostCaption({
  text,
  variant = 'feed',
  className,
}: {
  text: string;
  variant?: 'feed' | 'overlay';
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const overlay = variant === 'overlay';

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const measure = () => {
      if (expanded) return;
      const full = Math.max(outer.scrollHeight, inner.scrollHeight);
      setOverflowing(full > outer.clientHeight + 1);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [text, expanded]);

  return (
    <div className={cn(overlay ? 'space-y-1' : 'px-4 pt-2', className)}>
      <div ref={outerRef} className={expanded ? undefined : 'line-clamp-2'}>
        <div ref={innerRef}>
          <RichText text={text} tone={overlay ? 'overlay' : 'default'} />
        </div>
      </div>
      {overflowing || expanded ? (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className={cn(
            'text-[13px] font-semibold transition-colors hover:underline',
            overlay ? 'text-white' : 'text-primary',
          )}
          aria-expanded={expanded}
        >
          {expanded ? 'See less' : 'Read more'}
        </button>
      ) : null}
    </div>
  );
}
