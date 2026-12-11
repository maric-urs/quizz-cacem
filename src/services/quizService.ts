import { supabase } from '@/lib/supabase'
import { QUESTIONS, QUIZ_TITLE } from '@shared/questions'
import { pointsForSpeedRank } from '@shared/scoring'
import type { AnswerRecord, QuestionReveal, RoomPublicState } from '@shared/types'

type RoomRow = {
  id: string
  code: string
  phase: RoomPublicState['phase']
  question_index: number
  question_started_at: string | null
  reveal: QuestionReveal | null
}

type PlayerRow = {
  id: string
  name: string
  team: string
  score: number
}

type AnswerRow = {
  player_id: string
  question_index: number
  choice_index: number
  answered_at: string
}

type CreateRoomRow = { code: string; host_secret: string; room_id: string }
type JoinRoomRow = { player_id: string; room_id: string }

export async function createRoom() {
  const { data, error } = await supabase.rpc('quiz_create_room')
  if (error) throw error
  const row = (Array.isArray(data) ? data[0] : data) as CreateRoomRow | null
  if (!row?.code) throw new Error('CREATE_ROOM_FAILED')
  return row
}

export async function joinRoom(code: string, name: string, team: string, playerId?: string) {
  const { data, error } = await supabase.rpc('quiz_join_room', {
    p_code: code.trim(),
    p_name: name,
    p_team: team,
    p_player_id: playerId ?? null,
  })
  if (error) throw error
  const row = (Array.isArray(data) ? data[0] : data) as JoinRoomRow | null
  if (!row?.player_id) throw new Error('JOIN_FAILED')
  return row
}

export async function submitAnswer(code: string, playerId: string, choiceIndex: number) {
  const { data, error } = await supabase.rpc('quiz_submit_answer', {
    p_code: code,
    p_player_id: playerId,
    p_choice_index: choiceIndex,
  })
  if (error) throw error
  return Boolean(data)
}

export async function hostAction(
  code: string,
  hostSecret: string,
  action: 'start' | 'close' | 'leaderboard' | 'next',
  reveal?: QuestionReveal,
) {
  const { data, error } = await supabase.rpc('quiz_host_action', {
    p_code: code,
    p_host_secret: hostSecret,
    p_action: action,
    p_reveal_payload: reveal ?? null,
  })
  if (error) throw error
  return Boolean(data)
}

export function computeReveal(
  questionIndex: number,
  players: PlayerRow[],
  answers: AnswerRow[],
): QuestionReveal {
  const q = QUESTIONS[questionIndex]!
  const correct = q.correctIndex
  const forQuestion = answers.filter((a) => a.question_index === questionIndex)

  const correctAnswers = forQuestion
    .filter((a) => a.choice_index === correct)
    .sort((a, b) => new Date(a.answered_at).getTime() - new Date(b.answered_at).getTime())

  const totalCorrect = correctAnswers.length
  const rankByPlayer = new Map<string, number>()
  correctAnswers.forEach((a, i) => rankByPlayer.set(a.player_id, i + 1))

  const records: AnswerRecord[] = players.map((p) => {
    const ans = forQuestion.find((a) => a.player_id === p.id)
    if (!ans) {
      return {
        playerId: p.id,
        choiceIndex: -1,
        answeredAt: 0,
        correct: false,
        pointsEarned: 0,
        speedRank: null,
      }
    }
    const isCorrect = ans.choice_index === correct
    const rank = rankByPlayer.get(p.id) ?? null
    const points = isCorrect && rank ? pointsForSpeedRank(rank, totalCorrect) : 0
    return {
      playerId: p.id,
      choiceIndex: ans.choice_index,
      answeredAt: new Date(ans.answered_at).getTime(),
      correct: isCorrect,
      pointsEarned: points,
      speedRank: rank,
    }
  })

  records.sort((a, b) => {
    if (a.correct !== b.correct) return a.correct ? -1 : 1
    return (a.speedRank ?? 99) - (b.speedRank ?? 99)
  })

  const leaderboard = [...players]
    .map((p) => {
      const earned = records.find((r) => r.playerId === p.id)?.pointsEarned ?? 0
      return {
        id: p.id,
        name: p.name,
        team: p.team,
        score: p.score + earned,
      }
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'fr'))

  return {
    correctIndex: correct,
    explanation: q.explanation,
    answers: records,
    leaderboard,
  }
}

export async function fetchRoomBundleByCode(
  code: string,
): Promise<{ state: RoomPublicState; roomId: string } | null> {
  const { data: room, error } = await supabase
    .from('quiz_rooms')
    .select('id, code, phase, question_index, question_started_at, reveal')
    .eq('code', code.toUpperCase())
    .maybeSingle()
  if (error || !room) return null
  const state = await buildState(room as RoomRow, code.toUpperCase())
  return { state, roomId: room.id }
}

export async function fetchRoomStateByCode(code: string): Promise<RoomPublicState | null> {
  const bundle = await fetchRoomBundleByCode(code)
  return bundle?.state ?? null
}

export async function buildState(room: RoomRow, code: string): Promise<RoomPublicState> {
  const needAnswers = room.phase === 'question'
  const playersPromise = supabase
    .from('quiz_players')
    .select('id, name, team, score')
    .eq('room_id', room.id)
  const answersPromise = needAnswers
    ? supabase
        .from('quiz_answers')
        .select('player_id, question_index, choice_index, answered_at')
        .eq('room_id', room.id)
    : Promise.resolve({ data: [] as AnswerRow[], error: null })

  const [{ data: players, error: pErr }, { data: answers, error: aErr }] = await Promise.all([
    playersPromise,
    answersPromise,
  ])
  if (pErr) console.error('quiz_players', pErr)
  if (aErr) console.error('quiz_answers', aErr)

  const playerRows = (players ?? []) as PlayerRow[]
  const answerRows = (answers ?? []) as AnswerRow[]

  const q =
    room.question_index >= 0 && room.question_index < QUESTIONS.length
      ? QUESTIONS[room.question_index]
      : null

  const answersReceived =
    room.phase === 'question'
      ? answerRows.filter((a) => a.question_index === room.question_index).length
      : 0

  const sortedPlayers = [...playerRows]
    .map((p) => ({ id: p.id, name: p.name, team: p.team, score: p.score }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'fr'))

  let reveal = room.reveal
  if (reveal && (room.phase === 'reveal' || room.phase === 'leaderboard')) {
    reveal = {
      ...reveal,
      leaderboard: sortedPlayers,
    }
  }

  return {
    code,
    quizTitle: QUIZ_TITLE,
    phase: room.phase,
    questionIndex: room.question_index,
    totalQuestions: QUESTIONS.length,
    players: sortedPlayers,
    currentQuestion: q
      ? { id: q.id, title: q.title, body: q.body, choices: q.choices }
      : null,
    reveal,
    questionStartedAt: room.question_started_at
      ? new Date(room.question_started_at).getTime()
      : null,
    answersReceived,
  }
}

export async function fetchRoomState(roomId: string, code: string) {
  const { data: room, error } = await supabase
    .from('quiz_rooms')
    .select('id, code, phase, question_index, question_started_at, reveal')
    .eq('id', roomId)
    .single()
  if (error || !room) return null
  return buildState(room as RoomRow, code)
}

export function subscribeRoom(
  roomId: string,
  code: string,
  onState: (s: RoomPublicState) => void,
  options?: { watchAnswers?: boolean },
) {
  let debounce: ReturnType<typeof setTimeout> | null = null
  const refresh = () => {
    if (debounce) clearTimeout(debounce)
    debounce = setTimeout(async () => {
      const s = await fetchRoomState(roomId, code)
      if (s) onState(s)
    }, 350)
  }

  const channel = supabase.channel(`quiz-${roomId.slice(0, 8)}`).on(
    'postgres_changes',
    { event: 'UPDATE', schema: 'public', table: 'quiz_rooms', filter: `id=eq.${roomId}` },
    refresh,
  ).on(
    'postgres_changes',
    { event: 'INSERT', schema: 'public', table: 'quiz_players', filter: `room_id=eq.${roomId}` },
    refresh,
  )

  if (options?.watchAnswers) {
    channel.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'quiz_answers', filter: `room_id=eq.${roomId}` },
      refresh,
    )
  }

  channel.subscribe()

  return () => {
    if (debounce) clearTimeout(debounce)
    void supabase.removeChannel(channel)
  }
}