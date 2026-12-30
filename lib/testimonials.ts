export interface Testimonial {
  id: string;
  quote: string;
  author: string;
  initials?: string;
  featured?: boolean;
}

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 'anonymous-radar',
    quote:
      'Thanks for building Ascent. I use it for my job search, and Smart Job Radar is my favourite tool: it pulls listings from several platforms and scores them against my CV.',
    author: 'Anonymous',
    featured: true,
  },
  {
    id: 'r-liu',
    quote: 'I tried Ascent as a real job seeker and really enjoyed it.',
    author: 'R. Liu',
    initials: 'RL',
  },
  {
    id: 'm-liu',
    quote: 'Thanks for the Ascent, will definitely use it for my job search.',
    author: 'M. Liu',
    initials: 'ML',
  },
];
