// /data/fares.json for the Trip Cost Radar, built from the flight fares in the price database
// (src/data/prices/_flights.json, written by scripts/prices/fetch-fares.mjs). Each fare carries its travel dates.
import flights from '../../data/prices/_flights.json';
export function GET() {
  return new Response(JSON.stringify(flights), { headers: { 'Content-Type': 'application/json' } });
}
