export const TEAMS = [
  { id: 'violet', label: 'Équipe Violet', class: 'bg-violet-600' },
  { id: 'magenta', label: 'Équipe Magenta', class: 'bg-fuchsia-600' },
  { id: 'rouge', label: 'Équipe Rouge', class: 'bg-red-600' },
  { id: 'or', label: 'Équipe Or', class: 'bg-amber-500 text-slate-900' },
] as const

export const DEFAULT_TEAM = TEAMS[3].label