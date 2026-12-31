import { regions } from './directory';
export type Region = {
  name: string;
  countries: string[];
  other: number;
  merchants: string;
  updated: string;
};
// The source only names some of the countries in each region. Keep the rest as counts.
const extra: Record<string, string[]> = {
  Europe: [
    'Cyprus',
    'Czechia',
    'Denmark',
    'Finland',
    'Turkey',
    'United Kingdom',
  ],
  Africa: ['Egypt', 'Morocco'],
  'Middle East': ['Bahrain', 'Oman', 'United Arab Emirates'],
};
export const initialRegions: Region[] = regions.slice(1).map((row) => {
  const [names, remaining] = row[1]!.split(' and ');
  const more = extra[row[0]!] ?? [];
  return {
    name: row[0]!,
    countries: [...names!.split(', '), ...more],
    other: Math.max(0, parseInt(remaining ?? '0') - more.length),
    merchants: row[2]!,
    updated: row[4]!,
  };
});
export function updateRegions(
  list: Region[],
  region: Region | undefined,
  name: string,
  countries: string[],
  target: string,
) {
  const date = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
  const next = list.map((r) => {
    if (!target && r === region)
      return { ...r, name, countries, updated: date };
    if (r.name === target)
      return { ...r, countries: [...r.countries, ...countries], updated: date };
    const kept = r.countries.filter((c) => !countries.includes(c));
    return kept.length === r.countries.length
      ? r
      : { ...r, countries: kept, updated: date };
  });
  if (!region)
    next.push({ name, countries, other: 0, merchants: '0', updated: date });
  return next;
}
