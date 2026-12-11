// Sample data. Generated locally with a seeded random generator so it is stable between visits.
// It is always labelled as sample data in the interface and never presented as real statistics.
import { addDays, eachDay, todayISO } from './analytics.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ACCOUNTS = [
  { platform: 'Instagram', username: 'sample.studio', followers: 9200, growth: 11, reachBase: 5200, rate: 0.062 },
  { platform: 'X', username: 'sample_studio', followers: 4100, growth: 5, reachBase: 3300, rate: 0.034 },
  { platform: 'TikTok', username: 'samplestudio', followers: 6800, growth: 17, reachBase: 7800, rate: 0.082 },
  { platform: 'LinkedIn', username: 'sample-studio', followers: 2600, growth: 4, reachBase: 1500, rate: 0.048 },
];

const TOPICS = [
  ['Behind the scenes of our launch week', ['launch', 'team', 'behindthescenes']],
  ['Three lessons from shipping every week', ['buildinpublic', 'lessons', 'startup']],
  ['A quick tour of the new dashboard', ['product', 'demo', 'analytics']],
  ['Customer story: from spreadsheet to dashboard', ['casestudy', 'analytics', 'growth']],
  ['Quick tip: schedule posts for your best day', ['tips', 'socialmedia', 'growth']],
  ['What our data says about posting frequency', ['data', 'socialmedia', 'insights']],
  ['Meet the team behind the product', ['team', 'culture', 'behindthescenes']],
  ['Poll: which chart do you check first?', ['poll', 'analytics', 'community']],
  ['How we plan a content month in one hour', ['planning', 'tips', 'productivity']],
  ['Small wins this week', ['community', 'growth', 'startup']],
];
const TYPE_BOOST = { Video: 1.35, Carousel: 1.15, Image: 1, Text: 0.8 };
const TYPES = ['Image', 'Video', 'Carousel', 'Text'];

export function generateDemo({ seed = 7, end = todayISO(), days = 270 } = {}) {
  const rand = mulberry32(seed);
  const start = addDays(end, -(days - 1));
  const accounts = ACCOUNTS.map((a, i) => ({
    id: `demo-${i}`,
    platform: a.platform,
    username: a.username,
    followers: 0,
    following: 180 + i * 90,
  }));
  const daily = [];

  ACCOUNTS.forEach((a, i) => {
    let followers = a.followers;
    for (const date of eachDay(start, end)) {
      const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
      const weekend = weekday === 0 || weekday === 6 ? 0.78 : 1;
      followers += Math.round(a.growth * (0.6 + rand() * 0.9) * weekend + (rand() < 0.04 ? a.growth * 3 : 0));
      const reach = Math.round(a.reachBase * (0.75 + rand() * 0.55) * weekend);
      const inter = Math.round(reach * a.rate * (0.8 + rand() * 0.45));
      daily.push({
        id: `${a.platform}_${date}`,
        platform: a.platform,
        date,
        followers,
        following: accounts[i].following,
        likes: Math.round(inter * 0.74),
        comments: Math.round(inter * 0.14),
        shares: Math.round(inter * 0.12),
        reach,
        impressions: Math.round(reach * (1.25 + rand() * 0.2)),
      });
    }
    accounts[i].followers = followers;
  });

  const posts = [];
  let n = 0;
  for (const date of eachDay(start, end)) {
    ACCOUNTS.forEach((a) => {
      if (rand() > 0.17) return;
      const [caption, tags] = TOPICS[Math.floor(rand() * TOPICS.length)];
      const type = a.platform === 'TikTok' ? 'Video' : TYPES[Math.floor(rand() * TYPES.length)];
      const reach = Math.round(a.reachBase * (0.5 + rand() * 1.4) * TYPE_BOOST[type]);
      const rate = a.rate * (0.55 + rand() * 0.95) * TYPE_BOOST[type];
      const inter = Math.round(reach * rate);
      posts.push({
        id: `demo-p${n++}`,
        platform: a.platform,
        date,
        type,
        caption,
        hashtags: tags,
        likes: Math.round(inter * 0.74),
        comments: Math.round(inter * 0.15),
        shares: Math.max(1, Math.round(inter * 0.11)),
        reach,
        impressions: Math.round(reach * (1.2 + rand() * 0.25)),
      });
    });
  }
  return { accounts, daily, posts };
}

