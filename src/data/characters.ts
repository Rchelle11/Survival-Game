import type { CharacterDef, CharacterLoadout, CosmeticItem, CosmeticSlot } from '../types/game';

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'bubbles',
    name: 'Bubbles',
    tagline: 'Always bouncing back',
    bodyColor: '#3fb6ff',
    bellyColor: '#e9f8ff',
    price: 0,
    defaults: { hat: 'none', hair: 'tuft', glasses: 'none', outfit: 'stripes', shoes: 'red', accessory: 'none' },
  },
  {
    id: 'coral',
    name: 'Coral',
    tagline: 'Brave and bright',
    bodyColor: '#ff7a9c',
    bellyColor: '#fff0f4',
    price: 0,
    defaults: { hat: 'none', hair: 'bow', glasses: 'round', outfit: 'overalls', shoes: 'white', accessory: 'none' },
  },
  {
    id: 'sunny',
    name: 'Sunny',
    tagline: 'Fast feet, big smile',
    bodyColor: '#ffc93c',
    bellyColor: '#fff8e0',
    price: 0,
    defaults: { hat: 'cap', hair: 'none', glasses: 'none', outfit: 'tee', shoes: 'blue', accessory: 'none' },
  },
  {
    id: 'minty',
    name: 'Minty',
    tagline: 'Cool under pressure',
    bodyColor: '#4fe3b0',
    bellyColor: '#eafff7',
    price: 250,
    defaults: { hat: 'beanie', hair: 'none', glasses: 'shades', outfit: 'none', shoes: 'black', accessory: 'scarf' },
  },
  {
    id: 'grape',
    name: 'Grape',
    tagline: 'Royal survivor',
    bodyColor: '#9b6bff',
    bellyColor: '#f2ebff',
    price: 500,
    defaults: { hat: 'crown', hair: 'none', glasses: 'none', outfit: 'none', shoes: 'gold', accessory: 'cape' },
  },
];

export const BODY_COLORS: { id: string; color: string; price: number }[] = [
  { id: 'sky', color: '#3fb6ff', price: 0 },
  { id: 'pink', color: '#ff7a9c', price: 0 },
  { id: 'sun', color: '#ffc93c', price: 0 },
  { id: 'mint', color: '#4fe3b0', price: 0 },
  { id: 'grape', color: '#9b6bff', price: 0 },
  { id: 'tomato', color: '#ff5b45', price: 0 },
  { id: 'lime', color: '#9be15d', price: 50 },
  { id: 'snow', color: '#f4f7ff', price: 50 },
  { id: 'ink', color: '#3a3f5c', price: 100 },
  { id: 'peach', color: '#ffb38a', price: 50 },
];

export const COSMETICS: CosmeticItem[] = [
  { id: 'none', slot: 'hat', name: 'No Hat', price: 0 },
  { id: 'cap', slot: 'hat', name: 'Cap', price: 0, color: '#ff4d4d' },
  { id: 'beanie', slot: 'hat', name: 'Beanie', price: 60, color: '#2fb3a1' },
  { id: 'propeller', slot: 'hat', name: 'Propeller', price: 120, color: '#ffcf33' },
  { id: 'crown', slot: 'hat', name: 'Crown', price: 300, color: '#ffd84a' },
  { id: 'pirate', slot: 'hat', name: 'Pirate Hat', price: 180, color: '#2b2b3a' },

  { id: 'none', slot: 'hair', name: 'Bald', price: 0 },
  { id: 'tuft', slot: 'hair', name: 'Tuft', price: 0, color: '#5a3a1a' },
  { id: 'bow', slot: 'hair', name: 'Bow', price: 0, color: '#ff3d7f' },
  { id: 'spikes', slot: 'hair', name: 'Spikes', price: 80, color: '#ff9b2f' },
  { id: 'bun', slot: 'hair', name: 'Bun', price: 80, color: '#3a2a1a' },

  { id: 'none', slot: 'glasses', name: 'None', price: 0 },
  { id: 'round', slot: 'glasses', name: 'Round', price: 0, color: '#333344' },
  { id: 'shades', slot: 'glasses', name: 'Shades', price: 70, color: '#111111' },
  { id: 'goggles', slot: 'glasses', name: 'Swim Goggles', price: 120, color: '#2fd0ff' },

  { id: 'none', slot: 'outfit', name: 'None', price: 0 },
  { id: 'stripes', slot: 'outfit', name: 'Sailor Stripes', price: 0, color: '#1f5fbf' },
  { id: 'overalls', slot: 'outfit', name: 'Overalls', price: 0, color: '#3a6fd8' },
  { id: 'tee', slot: 'outfit', name: 'Tee', price: 0, color: '#ffffff' },
  { id: 'lifevest', slot: 'outfit', name: 'Life Vest', price: 150, color: '#ff7a1a' },

  { id: 'red', slot: 'shoes', name: 'Red Sneakers', price: 0, color: '#ff3b3b' },
  { id: 'white', slot: 'shoes', name: 'White Sneakers', price: 0, color: '#f4f4f4' },
  { id: 'blue', slot: 'shoes', name: 'Blue Sneakers', price: 0, color: '#2f7bff' },
  { id: 'black', slot: 'shoes', name: 'Black Boots', price: 40, color: '#222230' },
  { id: 'gold', slot: 'shoes', name: 'Gold Kicks', price: 200, color: '#ffcf3a' },

  { id: 'none', slot: 'accessory', name: 'None', price: 0 },
  { id: 'scarf', slot: 'accessory', name: 'Scarf', price: 60, color: '#ff4d6d' },
  { id: 'backpack', slot: 'accessory', name: 'Backpack', price: 100, color: '#ffb02e' },
  { id: 'cape', slot: 'accessory', name: 'Hero Cape', price: 250, color: '#e0303a' },
  { id: 'floatie', slot: 'accessory', name: 'Swim Ring', price: 150, color: '#ff5a5a' },
];

export const SLOTS: { slot: CosmeticSlot; label: string }[] = [
  { slot: 'hat', label: 'Hats' },
  { slot: 'hair', label: 'Hair' },
  { slot: 'glasses', label: 'Glasses' },
  { slot: 'outfit', label: 'Outfit' },
  { slot: 'shoes', label: 'Shoes' },
  { slot: 'accessory', label: 'Accessory' },
];

export const cosmeticKey = (slot: CosmeticSlot, id: string) => `${slot}:${id}`;
export const colorKey = (id: string) => `color:${id}`;

export const getCosmetic = (slot: CosmeticSlot, id: string) =>
  COSMETICS.find((c) => c.slot === slot && c.id === id);

export const getCharacter = (id: string) => CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];

export function loadoutForCharacter(id: string): CharacterLoadout {
  const c = getCharacter(id);
  return {
    characterId: c.id,
    bodyColor: c.bodyColor,
    hat: c.defaults.hat ?? 'none',
    hair: c.defaults.hair ?? 'none',
    glasses: c.defaults.glasses ?? 'none',
    outfit: c.defaults.outfit ?? 'none',
    shoes: c.defaults.shoes ?? 'red',
    accessory: c.defaults.accessory ?? 'none',
  };
}

/** Items every player owns from the start. */
export function defaultUnlockedCosmetics(): string[] {
  return [
    ...COSMETICS.filter((c) => c.price === 0).map((c) => cosmeticKey(c.slot, c.id)),
    ...BODY_COLORS.filter((c) => c.price === 0).map((c) => colorKey(c.id)),
  ];
}
