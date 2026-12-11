import { onMounted, onUnmounted, shallowRef, watch, type Ref } from 'vue'
import { fetchRoomBundleByCode, fetchRoomState, subscribeRoom } from '@/services/quizService'
import type { RoomPublicState } from '@shared/types'

export type RoomSyncMode = 'host' | 'player' | 'display'

function pollDelayMs(phase: RoomPublicState['phase'] | undefined, hidden: boolean): number | null {
  if (hidden) return 30_000
  if (!phase || phase === 'finished') return null
  if (phase === 'lobby' || phase === 'question') return 8_000
  return 12_000
}

export function useRoomByCode(code: Ref<string>, mode: RoomSyncMode = 'player') {
  const state = shallowRef<RoomPublicState | null>(null)
  const roomId = shallowRef<string | null>(null)
  const loading = shallowRef(true)
  const syncError = shallowRef<string | null>(null)
  let unsubscribe: (() => void) | null = null
  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let refreshInFlight = false

  async function refresh() {
    const normalized = code.value.trim().toUpperCase()
    if (normalized.length < 4) return null
    if (refreshInFlight) return state.value
    refreshInFlight = true
    try {
      if (roomId.value) {
        const s = await fetchRoomState(roomId.value, normalized)
        if (s) state.value = s
        return s
      }
      const bundle = await fetchRoomBundleByCode(normalized)
      if (bundle) {
        roomId.value = bundle.roomId
        state.value = bundle.state
      }
      return bundle?.state ?? null
    } finally {
      refreshInFlight = false
    }
  }

  function clearPoll() {
    if (pollTimer) clearTimeout(pollTimer)
    pollTimer = null
  }

  function schedulePoll() {
    clearPoll()
    const delay = pollDelayMs(state.value?.phase, document.hidden)
    if (delay === null) return
    const extra = mode === 'display' ? 4_000 : 0
    pollTimer = setTimeout(() => {
      void refresh().finally(() => schedulePoll())
    }, delay + extra)
  }

  function onVisibilityChange() {
    schedulePoll()
  }

  async function setup(c: string) {
    unsubscribe?.()
    unsubscribe = null
    clearPoll()
    loading.value = true
    syncError.value = null
    roomId.value = null
    state.value = null

    const normalized = c.trim().toUpperCase()
    if (normalized.length < 4) {
      loading.value = false
      return
    }

    const bundle = await fetchRoomBundleByCode(normalized)
    if (!bundle) {
      syncError.value = 'Salle introuvable.'
      loading.value = false
      return
    }

    roomId.value = bundle.roomId
    state.value = bundle.state

    unsubscribe = subscribeRoom(
      bundle.roomId,
      normalized,
      (s) => {
        state.value = s
        syncError.value = null
        schedulePoll()
      },
      { watchAnswers: mode === 'host' },
    )

    schedulePoll()
    loading.value = false
  }

  watch(code, (c) => void setup(c), { immediate: true })

  watch(
    () => state.value?.phase,
    () => schedulePoll(),
  )

  onMounted(() => {
    document.addEventListener('visibilitychange', onVisibilityChange)
  })

  onUnmounted(() => {
    unsubscribe?.()
    clearPoll()
    document.removeEventListener('visibilitychange', onVisibilityChange)
  })

  return { state, roomId, loading, syncError, refresh }
}