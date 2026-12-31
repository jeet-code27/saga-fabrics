import React from 'react';
import { SOCIAL_LINKS, SocialId } from '@/lib/social';

// lucide-react no longer ships brand icons, so these are drawn here.
export const SocialIcon = ({ id, className = 'w-4 h-4' }: { id: SocialId; className?: string }) => {
  if (id === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (id === 'facebook') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-1 .4-1.7 1.8-1.7h1.6V3.8c-.4-.1-1.4-.2-2.4-.2-2.6 0-4.2 1.5-4.2 4.4v2.5H7.5v3.3h2.8V22h3.2z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z" />
    </svg>
  );
};

/** Row of round buttons linking to the shop's profiles. */
export const SocialLinks = ({ tone }: { tone: 'dark' | 'light' }) => (
  <ul className="flex items-center gap-2.5">
    {SOCIAL_LINKS.map((s) => (
      <li key={s.id}>
        <a
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Saga Fabrics on ${s.label}`}
          className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
            tone === 'dark'
              ? 'border-white/20 text-[#FAF6F1] hover:bg-[#D9B871] hover:border-[#D9B871] hover:text-[#2B2723]'
              : 'border-[#E4D9CC] text-[#7A1B38] hover:bg-[#7A1B38] hover:border-[#7A1B38] hover:text-white'
          }`}
        >
          <SocialIcon id={s.id} className="w-[18px] h-[18px]" />
        </a>
      </li>
    ))}
  </ul>
);
