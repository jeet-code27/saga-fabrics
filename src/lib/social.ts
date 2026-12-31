// Social profiles and the Instagram reels shown on the home page.

export const SOCIAL_LINKS = [
  { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/saga.fabricss' },
  { id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/share/1Ktao9VvJg/' },
  { id: 'x', label: 'X (Twitter)', href: 'https://x.com/SagaFabrics' },
] as const;

export type SocialId = (typeof SOCIAL_LINKS)[number]['id'];

export const INSTAGRAM_HANDLE = '@saga.fabricss';
export const INSTAGRAM_URL = SOCIAL_LINKS[0].href;

/**
 * To add a reel, copy the code from its link:
 * instagram.com/<account>/reel/<code>/ and add a line here. The post must be public.
 */
export const REELS: { code: string; by: string; note: string }[] = [
  { code: 'DeJHKdtI4Ys', by: '@snewoohoo', note: 'Styling our short kurti for every day' },
  { code: 'Df2SDBbhe4v', by: '@saga.fabricss', note: 'Unboxing the white & navy chikankari kurti' },
];
