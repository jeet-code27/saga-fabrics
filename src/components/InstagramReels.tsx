'use client';

import React, { useEffect, useRef, useState } from 'react';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, REELS } from '@/lib/social';
import { SocialIcon } from '@/components/SocialIcons';

/**
 * Height of the strip Instagram draws under the video (link, like and comment icons, like count,
 * comment box). It can't be switched off, so the card is cut just above it.
 */
const FOOTER_HEIGHT = 152;

/** Instagram's own player. Loads only when the visitor scrolls near it, to keep the page fast. */
const Reel = ({ code, by, note }: (typeof REELS)[number]) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [near, setNear] = useState(false);
  const [height, setHeight] = useState(640);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '400px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The player reports its own height, so nothing is cut off at any width.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== 'https://www.instagram.com' || e.source !== frameRef.current?.contentWindow) return;
      try {
        const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        const h = Number(data?.details?.height);
        if (data?.type === 'MEASURE' && h > 200 && h < 1500) setHeight(h);
      } catch {
        // Not a height message.
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <figure className="snap-center shrink-0 w-[328px] md:w-[360px]">
      <div
        ref={boxRef}
        style={{ height: height - FOOTER_HEIGHT }}
        className={`rounded-2xl overflow-hidden border border-[#E4D9CC] bg-white flex justify-center ${near ? 'items-start' : 'items-center'}`}
      >
        {near ? (
          <iframe
            ref={frameRef}
            src={`https://www.instagram.com/reel/${code}/embed/`}
            title={`Instagram reel by ${by}: ${note}`}
            style={{ height }}
            className="w-full shrink-0 block"
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
            scrolling="no"
            allowFullScreen
          />
        ) : (
          <SocialIcon id="instagram" className="w-8 h-8 text-[#D8CBBB]" />
        )}
      </div>
      <figcaption className="mt-3 px-1">
        <a
          href={`https://www.instagram.com/reel/${code}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold text-[#7A1B38] hover:underline underline-offset-4"
        >
          {by}
        </a>
        <p className="text-[13px] text-[#6F665E]">{note}</p>
      </figcaption>
    </figure>
  );
};

export const InstagramReels: React.FC = () => (
  <section id="reels" className="py-14 md:py-20">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
        <div>
          <p className="text-[11px] uppercase tracking-[0.25em] text-[#A08350]">Reels</p>
          <h2 className="mt-1 text-3xl sm:text-5xl font-serif text-[#2B2723]">Seen on Instagram</h2>
          <p className="mt-2 text-sm text-[#6F665E] max-w-md">
            Our pieces on video, from creators we sent them to and from our own page.
          </p>
        </div>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="self-start sm:self-auto inline-flex items-center gap-2 bg-white px-4 py-2.5 rounded-full border border-[#E4D9CC] text-sm font-medium text-[#7A1B38] hover:border-[#7A1B38] transition-colors"
        >
          <SocialIcon id="instagram" />
          Follow {INSTAGRAM_HANDLE}
        </a>
      </div>

      <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex md:justify-center gap-4 md:gap-8 overflow-x-auto no-scrollbar snap-x snap-mandatory">
        {REELS.map((r) => (
          <Reel key={r.code} {...r} />
        ))}
      </div>
    </div>
  </section>
);
