export type GamePhase = 'lobby' | 'question' | 'reveal' | 'leaderboard' | 'finished'

export interface Question {
  id: number
  title: string
  body: string[]
  choices: string[]
  correctIndex: number
  explanation?: string
}

export interface Player {
  id: string
  name: string
  team: string
  score: number
}

export interface AnswerRecord {
  playerId: string
  choiceIndex: number
  answeredAt: number
  correct: boolean
  pointsEarned: number
  speedRank: number | null
}

export interface QuestionReveal {
  correctIndex: number
  explanation?: string
  answers: AnswerRecord[]
  leaderboard: Player[]
}

export interface RoomPublicState {
  code: string
  quizTitle: string
  phase: GamePhase
  questionIndex: number
  totalQuestions: number
  players: Player[]
  currentQuestion: Omit<Question, 'correctIndex' | 'explanation'> | null
  reveal: QuestionReveal | null
  questionStartedAt: number | null
  answersReceived: number
}

export const MAX_POINTS_PER_QUESTION = 1000
export const MIN_POINTS_CORRECT = 250