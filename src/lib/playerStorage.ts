const globalLegacyKey = 'quizPlayerId'

export function getPlayerIdForRoom(code: string): string | null {
  const c = code.trim().toUpperCase()
  return localStorage.getItem(`quizPlayerId:${c}`) ?? localStorage.getItem(globalLegacyKey)
}

export function setPlayerIdForRoom(code: string, playerId: string) {
  const c = code.trim().toUpperCase()
  localStorage.setItem(`quizPlayerId:${c}`, playerId)
  localStorage.removeItem(globalLegacyKey)
}

export function clearPlayerIdForRoom(code: string) {
  localStorage.removeItem(`quizPlayerId:${code.trim().toUpperCase()}`)
}