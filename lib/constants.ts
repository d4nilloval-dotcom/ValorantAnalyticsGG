export const TEAM_ROSTER = [
  'DavidG',
  'Legarzz',
  'Lubin',
  'Perez',
  'Frospo',
  'SantiChoped',
] as const;

export type TeamPlayer = (typeof TEAM_ROSTER)[number];

export const REGIONS = [
  { value: 'eu', label: 'Europa' },
  { value: 'na', label: 'Norteamérica' },
  { value: 'ap', label: 'Asia Pacífico' },
  { value: 'kr', label: 'Corea' },
  { value: 'br', label: 'Brasil' },
  { value: 'latam', label: 'Latinoamérica' },
] as const;

export const SIDES = [
  { value: 'ATK', label: 'Ataque' },
  { value: 'DEF', label: 'Defensa' },
] as const;
