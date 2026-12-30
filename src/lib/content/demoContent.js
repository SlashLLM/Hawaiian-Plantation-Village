import { normalizeSlug } from './validators.js';
import { BLANK_LINK } from './links.js';
import { createBlock } from './pageBlocks.js';

/**
 * Sample values behind the admin "Demo fill" buttons (DemoFillButton.jsx).
 *
 * Everything here is made up for demonstrations. The event page, upcoming event
 * and popup share one event so they can be shown as a connected story: once the
 * demo page is published, the other two link to it.
 */
const EVENT_NAME = 'Plantation Family Day';
const EVENT_IMAGE = '/digitized-photos/cny18_001_2h8a1742.webp';
const EVENT_IMAGE_ALT = 'A shaded path running between white camp houses at the Village';

function toIsoDate(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A Saturday three to four weeks out, so the demo event is always upcoming. */
function eventDate() {
  const date = new Date();
  date.setDate(date.getDate() + 21);
  date.setDate(date.getDate() + ((6 - date.getDay() + 7) % 7));
  return date;
}

function longDate(date, options = {}) {
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', ...options });
}

/** Adds a number when an earlier demo already used the name, as slugs are unique. */
function availableName(base, takenSlugs) {
  const taken = new Set(takenSlugs);
  let name = base;
  for (let n = 2; taken.has(normalizeSlug(name)); n += 1) name = `${base} ${n}`;
  return name;
}

const slugsOf = (rows = []) => rows.map((row) => row.slug);

/** Link to the published demo page when there is one, otherwise to Visit. */
function eventLink(customPages = [], label) {
  const page = customPages.find((p) => p.title?.startsWith(EVENT_NAME));
  return {
    ...BLANK_LINK,
    enabled: true,
    label,
    ...(page ? { kind: 'page', pageSlug: page.slug } : { kind: 'site', sitePage: 'visit' }),
  };
}

export function demoStory(entries) {
  const culture = availableName('Spanish', slugsOf(entries));
  return {
    status: 'published',
    title: 'The Spanish Family Kitchen',
    summary: 'Spanish families began arriving in 1907, bringing home cooking, music and close family ties to the camps.',
    body: 'Sample text for demonstration. Use this space for the camp’s history: when families arrived, where they lived, the work they did and the traditions they carried on.',
    category: culture,
    image_url: '/digitized-photos/IMG_6350.webp',
    sort_order: 9,
    metadata: {
      culture,
      arrival: '1907',
      isPlaceholder: false,
      oralHistory: {
        narrator: 'Sample Narrator (Granddaughter of a mill worker)',
        audioSimText: 'Recording: sample entry for demonstration.',
        mediaType: 'audio',
        transcript: 'Sample transcript for demonstration. The narrator’s words appear here, so visitors can read along while they listen.',
      },
    },
  };
}

export function demoPhotograph(entries) {
  const arkId = availableName('demo_6825', slugsOf(entries));
  return {
    status: 'published',
    title: 'Open lawn beside the village houses',
    summary: 'A wide lawn under a bright, cloudy sky, with red-roofed buildings and a low stone structure along the tree line.',
    body: 'Look for: the stone structure at the centre and the roof shapes on either side. Still to confirm: the exact date and where the photographer stood.',
    category: 'fwcgp',
    image_url: '/digitized-photos/IMG_6825.webp',
    sort_order: 0,
    metadata: {
      arkId,
      collection: 'fwcgp',
      filingCategory: 'Village grounds',
      accessionNumber: 'DEMO.001',
      subject: 'Lawn, red-roofed buildings and stone structure',
      donor: 'Friends of Waipahu Cultural Garden Park',
      photographer: 'Sample photographer',
      circaDate: 'ca. 2020s',
      relatedArkIds: ['img_6805', 'img_6115'],
      provisional: true,
    },
  };
}

export function demoEvent(items, customPages) {
  return {
    slug: '',
    date: '',
    startDate: toIsoDate(eventDate()),
    endDate: '',
    title: availableName(EVENT_NAME, slugsOf(items)),
    startTime: '09:00',
    endTime: '14:00',
    desc: 'Bring the whole ʻohana for a morning of guided house tours, plantation-era games, live music and local food.',
    image: EVENT_IMAGE,
    learnMore: eventLink(customPages, 'See the full program'),
  };
}

export function demoPage(pages) {
  const block = (type, values) => ({ ...createBlock(type), ...values });
  return {
    title: availableName(EVENT_NAME, slugsOf(pages)),
    seo: {
      description: 'Guided house tours, plantation-era games, live music and local food at Hawaii’s Plantation Village in Waipahu.',
      image: EVENT_IMAGE,
    },
    blocks: [
      block('hero', {
        stamp: 'COMMUNITY EVENT',
        title: EVENT_NAME,
        subtitle: 'A morning of stories, games and good food in the heart of Waipahu.',
        image: EVENT_IMAGE,
        imageAlt: EVENT_IMAGE_ALT,
      }),
      block('details', {
        title: 'Event details',
        items: [
          { label: 'Date', value: longDate(eventDate(), { year: 'numeric' }) },
          { label: 'Time', value: '9:00 AM – 2:00 PM' },
          { label: 'Location', value: '94-695 Waipahu Street, Waipahu' },
          { label: 'Admission', value: 'Sample: free for members' },
        ],
      }),
      block('twoColumn', {
        imageSide: 'right',
        image: '/digitized-photos/IMG_6103.webp',
        imageAlt: 'Red temple porch under a blue sky',
        eyebrow: 'What to expect',
        title: 'Step inside plantation life',
        paragraphs: [
          'Walk through the restored camp homes with a guide and hear how families from many places became neighbors.',
          'Then stay for plantation-era games, live music and local favorites from our food vendors.',
        ],
      }),
      block('cta', {
        title: 'Plan your day with us',
        description: 'Find opening hours, directions and parking before you come.',
        link: { ...BLANK_LINK, enabled: true, label: 'Plan your visit', kind: 'site', sitePage: 'visit' },
      }),
    ],
  };
}

export function demoPopup(customPages) {
  const date = eventDate();
  return {
    enabled: true,
    image: '/images/harvest-moon-artwork.jpg',
    alt: `Illustration of plantation homes and a basket of island produce. ${EVENT_NAME}, ${longDate(date)}, 9:00 AM to 2:00 PM.`,
    caption: `${EVENT_NAME} · ${longDate(date)} · 9:00 AM – 2:00 PM`,
    showUntil: toIsoDate(date),
    link: eventLink(customPages, 'See event details'),
    reshow: true,
  };
}

/** The next three fixed-date holidays, one per line. */
export function demoClosures() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return [
    [0, 1, 'New Year’s Day'],
    [2, 26, 'Prince Kūhiō Day'],
    [5, 11, 'King Kamehameha Day'],
    [6, 4, 'Independence Day'],
    [11, 25, 'Christmas Day'],
  ]
    .map(([month, day, name]) => {
      const date = new Date(today.getFullYear(), month, day);
      if (date < today) date.setFullYear(date.getFullYear() + 1);
      return { date, name };
    })
    .sort((a, b) => a.date - b.date)
    .slice(0, 3)
    .map(({ date, name }) => `${longDate(date)}: ${name}`)
    .join('\n');
}

export function demoNews(entries) {
  return {
    status: 'published',
    title: availableName('New Guided Tour Stop Opens at the Village', slugsOf(entries)),
    summary: 'Visitors can now step inside a restored camp kitchen as part of the daily guided tour.',
    body: 'Sample article for demonstration.\n\nThe restored kitchen shows how camp families cooked, stored food and shared meals. Guides will point out everyday tools and explain how each one was used.\n\nThe new stop is included in regular guided tours.',
    category: 'Community',
    event_date_label: toIsoDate(new Date()),
    image_url: '/digitized-photos/IMG_6350.webp',
    sort_order: 0,
    metadata: {},
  };
}

export function demoCareer(entries) {
  return {
    status: 'published',
    title: availableName('Museum Tour Guide', slugsOf(entries)),
    summary: 'Sample listing for demonstration. Lead small groups through the Village and bring the stories of plantation families to life.',
    metadata: {
      type: 'Part-Time',
      department: 'Education',
      compensation: '$18 – $20 per hour',
      hours: '16 – 20 hours per week, including Saturdays',
      responsibilities: [
        'Lead guided tours for visitors and school groups',
        'Welcome guests and answer questions',
        'Help set up for community events',
      ],
      requirements: [
        'Comfortable speaking to groups of all ages',
        'Interest in Hawaiʻi’s history and cultures',
        'Able to walk and stand outdoors for up to two hours',
      ],
    },
  };
}

export function demoModule(modules) {
  return {
    slug: '',
    title: availableName('Life in a Plantation Camp', slugsOf(modules)),
    grades: 'Grades 3-5',
    sort_order: (modules?.length ?? 0) + 1,
    is_active: true,
  };
}

export function demoCheckpoint(checkpoints) {
  return {
    slug: '',
    label: availableName('The Camp Kitchen', slugsOf(checkpoints)),
    video_url: '',
    body_text: 'Camp families cooked with simple tools and shared food with their neighbors. Look closely at the kitchen: what do you recognize, and what is different from yours?',
    sort_order: (checkpoints?.length ?? 0) + 1,
    challenge: {
      type: 'quiz',
      question: 'Why did families in the camps often share food?',
      choices: [
        'To trade recipes and build friendships',
        'Because cooking was not allowed',
        'Because every home had the same garden',
      ],
      correctIndex: 0,
      feedback: {
        correct: 'That’s right! Sharing food helped neighbors from different places become friends.',
        incorrect: 'Not quite. Think about how a shared meal brings people together.',
      },
    },
  };
}
