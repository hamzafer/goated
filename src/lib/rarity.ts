export type Rarity = 'legendary' | 'epic' | 'rare' | 'common';

export const RARITIES: { id: Rarity; label: string; min: number; rule: string }[] = [
  { id: 'legendary', label: 'Legendary', min: 1_000_000, rule: '1M+ views' },
  { id: 'epic', label: 'Epic', min: 100_000, rule: '100K+ views' },
  { id: 'rare', label: 'Rare', min: 10_000, rule: '10K+ views' },
  { id: 'common', label: 'Common', min: 0, rule: 'under 10K' },
];

/** Rarity comes straight from the post's views on X. */
export function rarityOf(views?: number) {
  return RARITIES.find((r) => (views ?? 0) >= r.min)!;
}
