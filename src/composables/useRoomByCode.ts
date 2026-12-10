import { onUnmounted, shallowRef, watch, type Ref } from 'vue'
import { supabase } from '@/lib/supabase'
import { fetchRoomStateByCode, subscribeRoom } from '@/services/quizService'
import type { RoomPublicState } from '@shared/types'

export function useRoomByCode(code: Ref<string>) {
  const state = shallowRef<RoomPublicState | null>(null)
  const roomId = shallowRef<string | null>(null)
  const loading = shallowRef(true)
  let unsubscribe: (() => void) | null = null

  async function setup(c: string) {
    unsubscribe?.()
    unsubscribe = null
    loading.value = true
    roomId.value = null
    state.value = null

    const normalized = c.trim().toUpperCase()
    if (normalized.length < 4) {
      loading.value = false
      return
    }

    const initial = await fetchRoomStateByCode(normalized)
    if (!initial) {
      loading.value = false
      return
    }
    state.value = initial

    const { data: room } = await supabase
      .from('quiz_rooms')
      .select('id')
      .eq('code', normalized)
      .maybeSingle()

    if (!room?.id) {
      loading.value = false
      return
    }

    roomId.value = room.id
    unsubscribe = subscribeRoom(room.id, normalized, (s) => {
      state.value = s
    })
    loading.value = false
  }

  watch(code, (c) => void setup(c), { immediate: true })

  onUnmounted(() => unsubscribe?.())

  return { state, roomId, loading, refresh: () => setup(code.value) }
}