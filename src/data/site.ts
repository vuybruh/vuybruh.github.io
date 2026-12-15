// Edit photographer profile, bio, shooting notes, and social links here.
export const SITE = {
  brand: 'Vuyfoto',
  photographer: 'Nguyễn Hồng Thúy Vy',
  handle: '@vuy_bruh',
  heroSubtitle: 'Frames of Light & Quiet',
  location: 'Saigon, Vietnam',
  pageTitle: 'Vuyfoto — Nguyễn Hồng Thúy Vy | Photography Portfolio',
  pageDescription:
    'Candid concept photography portfolio by Nguyễn Hồng Thúy Vy (Vuyfoto) in Saigon — sunlit canopies, warm timber rooms, and unhurried portraits made for camera-shy subjects.',

  hero: {
    lead: 'Capturing sunlit afternoons, shaded green canopies, and quiet, unforced moments — made especially for anyone who feels camera-shy.',
    focusLabel: 'Practice',
    focusValue: 'Candid Portraits & Stories',
    primaryCta: 'Featured Frames',
    secondaryCta: 'Concept Archive',
  },

  intro: {
    greetingPrefix: 'Hi, I am',
    name: 'Nguyễn Hồng Thúy Vy',
    bioParagraphs: [
      'A photographer capturing raw moments and multifaceted beauty across goth, street, and nature. Weaving artistry with visual storytelling, I craft frames that linger—where every shot echoes authenticity, depth, and soul.',
      'From moody silhouettes beneath overcast city wires to sunlit alleyways and deep woodland hush, I chase the quiet pulse between shadow and warmth—holding space for every frame to feel unscripted, intimate, and unmistakably real.',
    ],
    themes: 'Goth · Street · Nature',
    bannerCaption: 'Portrait & Visual Journal',
    carouselWord: 'Fragments',
  },

  featured: {
    headingEn: 'Fleeting Hours',
    lead: 'A quiet glimpse across sun-drenched fields, warm timber light, and late-dusk flash — take a moment to see if this mood and color world feels like yours.',
  },

  archive: {
    headingEn: 'Concept Archive',
    lead: 'Each series is gathered as its own small edition — browse the covers and step inside any album to experience the full story.',
  },

  philosophy: {
    headingEn: 'Let it happen',
    headingSub: 'No stiff posing — just space for the real moment to unfold.',
    body: [
      'I love photographing sunlight slipping through leaves, late-afternoon warmth across a quiet room, and still twilight corners around Saigon.',
      'Many of these sets were photographed with people who told me they feel awkward in front of a lens or never know how to pose — step into the right light, let a gentle song play, and simply be yourself.',
    ],
  },

  about: {
    headingEn: 'Notes & Booking',
    headingSub: 'A few gentle notes before we shoot',
    intro:
      "If a mood, color palette, or quiet story here stays with you, I'd love to build a session around your own pace. Reach out anytime with a moodboard, a favorite song, or even just a rough idea—we'll shape the rest together.",
    notes: [
      {
        label: "Who It's For",
        detail:
          'Available for solo portrait concepts (female clients only), natural couples, and graduation group shoots — whether playful and lively or calm and laid-back.',
      },
      {
        label: 'Locations',
        detail:
          'I keep a curated list of quiet Saigon spots (parks, tall-grass meadows, sunlit rooms) along with a few small props depending on the concept — or we can shoot wherever you have in mind.',
      },
      {
        label: 'Preparation',
        detail:
          'I focus purely on shooting and color-grading on my Sony α7C II, without makeup or wardrobe rental — bring the outfits and styling that feel most like you.',
      },
      {
        label: 'Booking',
        detail:
          'Kept at student-friendly rates. If a mood or concept here speaks to you, send a direct message on Instagram or Threads to talk ideas and dates.',
      },
    ],
  },

  socials: [
    {
      name: 'Instagram',
      handle: '@vuy_bruh',
      url: 'https://www.instagram.com/vuy_bruh/',
      cta: 'Message on Instagram',
    },
    {
      name: 'Threads',
      handle: '@vuy_bruh',
      url: 'https://www.threads.com/@vuy_bruh',
      cta: 'Message on Threads',
    },
  ],
} as const;
