export const SITE = {
  name: 'Voyagelo',
  url: 'https://www.voyagelo.com',
  author: 'Voyagelo Content Team',
  tagline: 'Budget travel guides, trip costs and booking tips',
  description: 'Voyagelo publishes budget travel guides with real trip costs in US dollars, checked against current prices, plus booking tips for travellers who want to spend less.',
  gtm: 'GTM-N8P3FRD9', // Google tag for the Voyagelo Website GA4 property
  // Brevo sign-up form address (Brevo > Contacts > Forms > Share > Embed: the form's action URL).
  // While empty, no sign-up form shows anywhere.
  // true once the Brevo form has a SIGNUP_SOURCE field (Forms > Design > Attribute), so each contact keeps its source.
  brevoSourceField: false,
  // true once the Brevo form also has PLAN_URL, DESTINATION and FIRSTNAME fields, so the email links to the reader's own plan.
  brevoPlanFields: false,
  brevoForm: 'https://8c27f8f4.sibforms.com/serve/MUIFACb3jX3xn5zE2Ofeww8TloPLkQxb4tRwJ1EIO-luhfvAimfpbhL81GgyW2IzcuNUjI4bxpT00gou6h0IzzmXo_hkw6czO-hkLSA6X1sFOiuUMuFaicj7w7Fl4TKyL-RVcgpGaDcw1VaeKKQTi-q0yhpLwnzXib1vk1IH_9lXvBgPG4eRVNACQ5CtH8mU7LIguilYkpNpg5uMbw==',
  // Official accounts (taken from the old Blogger theme). Remove a line to hide it.
  social: [
    { name: 'Instagram', url: 'https://www.instagram.com/voyagelo/' },
    { name: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61560893701835' },
    { name: 'Pinterest', url: 'https://www.pinterest.com/Voyagelo/' },
    { name: 'YouTube', url: 'https://www.youtube.com/@VoyageloTravel' },
    { name: 'X', url: 'https://x.com/Voyagelo' },
  ],
};

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const REGIONS: Record<string, string[]> = {
  Asia: ['India', 'Japan', 'Vietnam', 'Nepal', 'Indonesia', 'Cambodia', 'Thailand'],
  Europe: ['Italy', 'Romania', 'Portugal', 'Spain', 'Greece', 'Croatia', 'UK', 'Norway'],
  Americas: ['Mexico', 'Caribbean', 'Canada'],
  'Middle East & Africa': ['Dubai', 'Egypt'],
};

export const placeOf = (labels: string[]) => labels.find((l) => l !== 'Budget Travel') ?? '';
export function regionOf(labels: string[]) {
  const place = placeOf(labels);
  for (const [region, places] of Object.entries(REGIONS)) if (places.includes(place)) return region;
  return 'Worldwide';
}
export function typeOf(title: string) {
  if (/resort|villa|luxur/i.test(title)) return 'Splurge';
  if (/\b\d+[- ]day\b|itinerary|week in/i.test(title)) return 'Itinerary';
  if (/beach|shore/i.test(title)) return 'Beaches';
  if (/cheapest|under \$|budget|cheap/i.test(title)) return 'Budget picks';
  return 'Guide';
}
export const TYPES = ['Itinerary', 'Budget picks', 'Guide', 'Beaches', 'Splurge'];
export const readMins = (body = '') => Math.max(1, Math.round(body.split(/\s+/).length / 220));
// Small card image: local images get a pre-made thumbnail, remote ones are used as they are.
export const thumb = (src = '') => (src.startsWith('/images/') ? src.replace('/images/', '/images/t/') : src);

export function cardData(p: any) {
  const d = p.data;
  return {
    title: d.title, href: d.path, description: d.description, image: d.heroImage || '',
    place: placeOf(d.labels), region: regionOf(d.labels), type: typeOf(d.title), mins: readMins(p.body),
  };
}
