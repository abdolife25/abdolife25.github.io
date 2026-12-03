// Free trip-plan PDFs (one per trip-cost guide). Same numbers as the Radar, from the same guides.
import { getCollection } from 'astro:content';
import { parseDest, type Dest } from './radar';
import { PARTNERS, offersFor, CATEGORY } from './affiliates';
import months from '../data/plan-months.json';

export interface PlanDeal { job: string; name: string; blurb: string; href: string }
export interface Photo { src: string; alt: string; caption: string; credit: string }
export interface Plan extends Dest {
  deals: PlanDeal[]; updated: string; photos: Photo[]; heroCredit: string;
  months: { best: number[]; cheap: number[]; peak: number[] } | null; biggest: string;
}

const CAT_NAME: Record<string, string> = { stay: 'Beds', food: 'Food', move: 'Local transport', intercity: 'Trains or buses between cities', sights: 'Sights and tours' };

// Photos in the guide: ![alt](/images/x.jpg) followed by *Caption · Photo: [Name](url) on [Pexels](url)*
function photosOf(body: string): Photo[] {
  const out: Photo[] = [];
  for (const m of body.matchAll(/!\[([^\]]*)\]\((\/images\/[^)\s]+)\)\s*\n\*([^\n]+)\*/g)) {
    const [cap, cred] = m[3].split(/\s+·\s+Photo:\s*/);
    const name = (cred ?? '').match(/\[([^\]]+)\]/)?.[1] ?? '';
    const site = (cred ?? '').match(/ on \[([^\]]+)\]/)?.[1] ?? '';
    out.push({ src: m[2], alt: m[1], caption: cap.trim(), credit: name ? `${name}${site ? ' / ' + site : ''}` : '' });
  }
  return out;
}

export async function getPlans(): Promise<Plan[]> {
  const all = await getCollection('posts');
  const out: Plan[] = [];
  for (const p of all.filter((x) => /-trip-cost\.html$/.test(x.data.path))) {
    const d = parseDest(p, all); if (!d) continue;
    const offers = offersFor(d.labelPlace, d.region);
    const by = (cat: string) => offers.find((o) => CATEGORY[o.id] === cat)?.id;
    const jobs: [string, string | undefined][] = [['Flights', by('flight')], ['Beds', 'hostelworld'], ['Tickets and tours', by('tickets') ?? 'klook'], ['Car hire', by('car')], ['Mobile data', 'yesim'], ['Travel insurance', 'travelex']];
    const deals = jobs.filter(([, id]) => id).map(([job, id]) => ({ job, name: PARTNERS[id!].name, blurb: PARTNERS[id!].blurb, href: `https://www.voyagelo.com/go/${id}.html?s=pdf-${d.key}` }));
    const u = p.data.updatedDate ?? p.data.pubDate;
    const body: string = p.body ?? '';
    const heroName = body.match(/Header photo:\s*\[([^\]]+)\][^\n]*? on \[([^\]]+)\]/);
    const big = Object.entries(d.cats).filter(([, c]) => c).sort((a, b) => b[1]!.tight[1] - a[1]!.tight[1])[0][0];
    out.push({
      ...d, deals, updated: new Date(u).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      photos: photosOf(body).filter((x) => x.src !== d.image), heroCredit: heroName ? `${heroName[1]} / ${heroName[2]}` : '',
      months: (months as any)[d.key] ?? null, biggest: CAT_NAME[big],
    });
  }
  return out.sort((a, b) => a.total.tight[0] - b.total.tight[0]);
}
