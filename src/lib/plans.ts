// Free trip-plan PDFs (one per trip-cost guide). Same numbers as the Radar, from the same guides.
import { getCollection } from 'astro:content';
import { parseDest, type Dest } from './radar';
import { PARTNERS, offersFor, CATEGORY } from './affiliates';

export interface PlanDeal { job: string; name: string; blurb: string; href: string }
export interface Plan extends Dest { deals: PlanDeal[]; updated: string }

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
    out.push({ ...d, deals, updated: new Date(u).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) });
  }
  return out.sort((a, b) => a.total.tight[0] - b.total.tight[0]);
}
