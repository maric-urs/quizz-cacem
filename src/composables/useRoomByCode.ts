import { onUnmounted, shallowRef, watch, type Ref } from 'vue'
import { supabase } from '@/lib/supabase'
import { fetchRoomState, fetchRoomStateByCode, subscribeRoom } from '@/services/quizService'
import type { RoomPublicState } from '@shared/types'

const POLL_MS = 2000

export function useRoomByCode(code: Ref<string>) {
  const state = shallowRef<RoomPublicState | null>(null)
  const roomId = shallowRef<string | null>(null)
  const loading = shallowRef(true)
  const syncError = shallowRef<string | null>(null)
  let unsubscribe: (() => void) | null = null
  let pollTimer: ReturnType<typeof setInterval> | null = null

  async function refresh() {
    const normalized = code.value.trim().toUpperCase()
    if (normalized.length < 4) return null
    if (roomId.value) {
      const s = await fetchRoomState(roomId.value, normalized)
      if (s) state.value = s
      return s
    }
    const s = await fetchRoomStateByCode(normalized)
    if (s) state.value = s
    return s
  }

  async function setup(c: string) {
    unsubscribe?.()
    unsubscribe = null
    if (pollTimer) clearInterval(pollTimer)
    pollTimer = null
    loading.value = true
    syncError.value = null
    roomId.value = null
    state.value = null

    const normalized = c.trim().toUpperCase()
    if (normalized.length < 4) {
      loading.value = false
      return
    }

    const initial = await fetchRoomStateByCode(normalized)
    if (!initial) {
      syncError.value = 'Salle introuvable.'
      loading.value = false
      return
    }
    state.value = initial

    const { data: room, error } = await supabase
      .from('quiz_rooms')
      .select('id')
      .eq('code', normalized)
      .maybeSingle()

    if (error || !room?.id) {
      syncError.value = 'Impossible de charger la salle.'
      loading.value = false
      return
    }

    roomId.value = room.id
    unsubscribe = subscribeRoom(room.id, normalized, (s) => {
      state.value = s
      syncError.value = null
    })

    pollTimer = setInterval(() => {
      void refresh()
    }, POLL_MS)

    loading.value = false
  }

  watch(code, (c) => void setup(c), { immediate: true })

  onUnmounted(() => {
    unsubscribe?.()
    if (pollTimer) clearInterval(pollTimer)
  })

  return { state, roomId, loading, syncError, refresh }
}