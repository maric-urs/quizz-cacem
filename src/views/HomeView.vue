<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import QuizLayout from '@/components/QuizLayout.vue'
import TeamPicker from '@/components/TeamPicker.vue'
import { DEFAULT_TEAM } from '@/lib/teams'
import { setPlayerIdForRoom } from '@/lib/playerStorage'
import { createRoom, joinRoom } from '@/services/quizService'
import { supabaseErrorIncludes } from '@/lib/errors'

const router = useRouter()
const joinCode = ref('')
const name = ref('')
const team = ref(DEFAULT_TEAM)
const error = ref('')
const loadingHost = ref(false)
const loadingJoin = ref(false)

async function createGame() {
  error.value = ''
  loadingHost.value = true
  try {
    const row = await createRoom()
    localStorage.setItem(`quizHostSecret:${row.code}`, row.host_secret)
    localStorage.setItem(`quizRoomId:${row.code}`, row.room_id)
    router.push({ name: 'host', params: { code: row.code } })
  } catch {
    error.value = 'Création impossible.'
  } finally {
    loadingHost.value = false
  }
}

async function joinPlayer() {
  const code = joinCode.value.trim()
  if (code.length < 4) {
    error.value = 'Code à 4 chiffres.'
    return
  }
  if (!name.value.trim()) {
    error.value = 'Prénom requis.'
    return
  }
  loadingJoin.value = true
  error.value = ''
  try {
    const res = await joinRoom(code, name.value, team.value)
    setPlayerIdForRoom(code, res.player_id)
    localStorage.setItem('quizRoomCode', code.toUpperCase())
    localStorage.setItem('quizPlayerName', name.value.trim())
    await router.push({
      name: 'player',
      params: { code },
      query: { name: name.value.trim(), team: team.value },
    })
  } catch (e: unknown) {
    if (supabaseErrorIncludes(e, 'GAME_STARTED')) {
      error.value = 'Partie déjà lancée.'
    } else if (supabaseErrorIncludes(e, 'ROOM_NOT_FOUND')) {
      error.value = 'Code incorrect.'
    } else {
      error.value = 'Connexion impossible.'
    }
  } finally {
    loadingJoin.value = false
  }
}
</script>

<template>
  <QuizLayout show-nav>
    <section class="rounded-2xl bg-gradient-to-br from-fuchsia-600 to-[#5b21b6] p-5 text-white">
      <h2 class="mb-4 text-xl font-bold">Joueur</h2>
      <div class="space-y-3">
        <input
          v-model="joinCode"
          inputmode="numeric"
          maxlength="4"
          placeholder="Code salle"
          class="w-full rounded-xl border-0 bg-white px-4 py-3 text-lg font-bold tracking-widest text-slate-900"
        />
        <input
          v-model="name"
          maxlength="24"
          placeholder="Prénom"
          class="w-full rounded-xl border-0 bg-white px-4 py-3 text-slate-900"
        />
        <TeamPicker v-model="team" />
        <button
          type="button"
          class="w-full rounded-full bg-white py-3 font-bold text-fuchsia-700 disabled:opacity-50"
          :disabled="loadingJoin"
          @click="joinPlayer"
        >
          {{ loadingJoin ? '…' : 'Jouer' }}
        </button>
      </div>
    </section>

    <section class="rounded-2xl border border-white/15 bg-white/10 p-4 text-white">
      <h3 class="font-bold">Animateur</h3>
      <button
        type="button"
        class="mt-3 w-full rounded-full bg-amber-400 py-3 font-bold text-slate-900 disabled:opacity-50"
        :disabled="loadingHost"
        @click="createGame"
      >
        {{ loadingHost ? '…' : 'Créer une salle' }}
      </button>
    </section>

    <p v-if="error" class="text-center text-sm text-amber-200">{{ error }}</p>
  </QuizLayout>
</template>