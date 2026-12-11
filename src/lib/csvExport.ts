import { CHOICE_LABELS } from '@/lib/choices'

export type ExportPayload = {
  code: string
  phase: string
  players: { name: string; team: string; score: number }[]
  answers: {
    player_name: string
    team: string
    question_index: number
    choice_index: number
    answered_at: string
  }[]
}

function csvEscape(value: string | number): string {
  const s = String(value)
  if (/[;"\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

export function buildResultsCsv(data: ExportPayload): string {
  const lines: string[] = []
  lines.push('SEPARATOR=;')
  lines.push(`Salle;${csvEscape(data.code)}`)
  lines.push(`Phase;${csvEscape(data.phase)}`)
  lines.push('')
  lines.push('Classement')
  lines.push('Rang;Joueur;Équipe;Score')
  data.players.forEach((p, i) => {
    lines.push([i + 1, p.name, p.team, p.score].map(csvEscape).join(';'))
  })
  lines.push('')
  lines.push('Réponses détaillées')
  lines.push('Joueur;Équipe;Question;Choix;Horodatage')
  for (const a of data.answers) {
    const q = `Q${a.question_index + 1}`
    const choice =
      a.choice_index >= 0 && a.choice_index < 4
        ? CHOICE_LABELS[a.choice_index]
        : '—'
    lines.push(
      [a.player_name, a.team, q, choice, a.answered_at].map(csvEscape).join(';'),
    )
  }
  return `\uFEFF${lines.join('\r\n')}`
}

export function downloadCsv(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}