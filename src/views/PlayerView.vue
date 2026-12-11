<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QuizLayout from '@/components/QuizLayout.vue'
import TeamPicker from '@/components/TeamPicker.vue'
import { useRoomByCode } from '@/composables/useRoomByCode'
import { supabaseErrorIncludes } from '@/lib/errors'
import { CHOICE_LABELS, CHOICE_STYLES } from '@/lib/choices'
import { getPlayerIdForRoom, setPlayerIdForRoom } from '@/lib/playerStorage'
import { DEFAULT_TEAM } from '@/lib/teams'
import { joinRoom, submitAnswer } from '@/services/quizService'

const route = useRoute()
const router = useRouter()
const codeRef = computed(() => String(route.params.code ?? ''))
const { state, loading, syncError, refresh } = useRoomByCode(codeRef)

const name = ref(String(route.query.name ?? localStorage.getItem('quizPlayerName') ?? ''))
const team = ref(String(route.query.team ?? DEFAULT_TEAM))
const playerId = ref<string | null>(null)
const joined = ref(false)
const joinError = ref('')
const joining = ref(false)
const selected = ref<number | null>(null)
const locked = ref(false)

function syncPlayerIdFromStorage() {
  if (codeRef.value) playerId.value = getPlayerIdForRoom(codeRef.value)
}

onMounted(() => {
  const storedCode = localStorage.getItem('quizRoomCode')
  if (!route.params.code && storedCode) {
    router.replace({ name: 'player', params: { code: storedCode } })
    return
  }
  syncPlayerIdFromStorage()
  if (codeRef.value && name.value.trim()) void tryJoin()
})

watch(codeRef, () => {
  syncPlayerIdFromStorage()
  joined.value = false
  if (codeRef.value && name.value.trim()) void tryJoin()
})

watch(
  () => state.value,
  (s) => {
    if (!s || !playerId.value) return
    const mine = s.reveal?.answers.find((a) => a.playerId === playerId.value)
    if (s.phase === 'question') {
      const sel = localStorage.getItem(`quizAnswer:${s.code}:${s.questionIndex}`)
      if (sel !== null) {
        selected.value = Number(sel)
        locked.value = true
      } else {
        selected.value = null
        locked.value = false
      }
    }
    if (s.phase === 'reveal' && mine) {
      selected.value = mine.choiceIndex >= 0 ? mine.choiceIndex : null
      locked.value = true
    }
    if (joined.value && s.players.some((p) => p.id === playerId.value)) {
      joinError.value = ''
    }
  },
  { deep: true },
)

async function tryJoin() {
  const code = codeRef.value
  if (!code || !name.value.trim() || joining.value) return
  joining.value = true
  joinError.value = ''
  try {
    const storedId = getPlayerIdForRoom(code)
    const res = await joinRoom(code, name.value, team.value, storedId ?? undefined)
    playerId.value = res.player_id
    setPlayerIdForRoom(code, res.player_id)
    localStorage.setItem('quizRoomCode', code.toUpperCase())
    localStorage.setItem('quizPlayerName', name.value.trim())
    joined.value = true
    await refresh()
    if (!route.params.code) {
      router.replace({ name: 'player', params: { code }, query: { name: name.value, team: team.value } })
    }
  } catch (e: unknown) {
    joined.value = false
    if (supabaseErrorIncludes(e, 'GAME_STARTED')) {
      joinError.value = 'La partie a déjà commencé. Demandez à l’animateur de relancer une salle.'
    } else if (supabaseErrorIncludes(e, 'ROOM_NOT_FOUND')) {
      joinError.value = 'Code salle incorrect.'
    } else {
      joinError.value = 'Connexion impossible. Réessayez.'
    }
  } finally {
    joining.value = false
  }
}

async function submit(choiceIndex: number) {
  if (locked.value || !state.value || state.value.phase !== 'question' || !playerId.value) return
  const ok = await submitAnswer(state.value.code, playerId.value, choiceIndex)
  if (ok) {
    selected.value = choiceIndex
    locked.value = true
    localStorage.setItem(
      `quizAnswer:${state.value.code}:${state.value.questionIndex}`,
      String(choiceIndex),
    )
    await refresh()
  }
}

const myReveal = computed(() => {
  if (!state.value?.reveal || !playerId.value) return null
  return state.value.reveal.answers.find((a) => a.playerId === playerId.value) ?? null
})

const myScore = computed(
  () => state.value?.players.find((p) => p.id === playerId.value)?.score ?? 0,
)

const myRank = computed(() => {
  if (!state.value || !playerId.value) return null
  const idx = state.value.players.findIndex((p) => p.id === playerId.value)
  return idx >= 0 ? idx + 1 : null
})

const playerCount = computed(() => state.value?.players.length ?? 0)

const needsJoinForm = computed(() => !joined.value && !joining.value)
</script>

<template>
  <QuizLayout badge="Espace participant">
    <section
      v-if="needsJoinForm"
      class="rounded-3xl bg-gradient-to-br from-fuchsia-600 to-[#5b21b6] p-6 text-white"
    >
      <h2 class="mb-4 text-xl font-bold">Connexion à la salle {{ codeRef || '—' }}</h2>
      <input
        v-model="name"
        class="mb-3 w-full rounded-xl bg-white px-4 py-3 text-slate-900"
        placeholder="Prénom"
      />
      <TeamPicker v-model="team" />
      <button
        class="mt-4 w-full rounded-full bg-white py-3 font-bold text-fuchsia-700 disabled:opacity-50"
        :disabled="joining || !name.trim() || !codeRef"
        @click="tryJoin"
      >
        {{ joining ? 'Connexion…' : 'Rejoindre' }}
      </button>
      <p v-if="joinError" class="mt-2 text-sm text-amber-200">{{ joinError }}</p>
    </section>

    <p v-else-if="joining || (loading && !state)" class="text-center text-white/80">Connexion…</p>
    <p v-else-if="syncError" class="text-center text-amber-200">{{ syncError }}</p>

    <template v-else-if="state && joined">
      <section v-if="state.phase === 'lobby'" class="rounded-2xl bg-white/10 p-6 text-center text-white">
        <p class="text-xl font-semibold">En attente du lancement…</p>
        <p class="mt-2 text-white/70">
          {{ playerCount }} joueur{{ playerCount > 1 ? 's' : '' }} · {{ team }}
        </p>
      </section>

      <section v-if="state.phase === 'question' && state.currentQuestion" class="space-y-4">
        <div class="rounded-2xl bg-white p-5 text-slate-900">
          <p class="text-sm font-bold text-fuchsia-600">{{ state.currentQuestion.title }}</p>
          <ul class="mt-2 space-y-1 text-sm">
            <li v-for="(line, i) in state.currentQuestion.body" :key="i">{{ line }}</li>
          </ul>
        </div>
        <div class="grid gap-3">
          <button
            v-for="(choice, i) in state.currentQuestion.choices"
            :key="i"
            type="button"
            class="rounded-2xl border-2 px-4 py-4 text-left text-lg font-semibold text-white disabled:opacity-60"
            :class="[CHOICE_STYLES[i], selected === i ? 'ring-4 ring-white' : '']"
            :disabled="locked"
            @click="submit(i)"
          >
            {{ CHOICE_LABELS[i] }}. {{ choice }}
          </button>
        </div>
        <p v-if="locked" class="text-center font-medium text-emerald-300">Réponse envoyée ✓</p>
      </section>

      <section
        v-if="state.phase === 'reveal' && myReveal"
        class="rounded-2xl bg-white/10 p-6 text-center text-white"
      >
        <p
          class="text-3xl font-black"
          :class="myReveal.correct ? 'text-emerald-300' : 'text-white/60'"
        >
          {{ myReveal.correct ? `+${myReveal.pointsEarned} pts` : '0 pt' }}
        </p>
        <p v-if="myReveal.correct && myReveal.speedRank" class="mt-1 text-sm text-white/70">
          {{ myReveal.speedRank }}{{ myReveal.speedRank === 1 ? 'er' : 'e' }} bonne réponse
        </p>
      </section>

      <section
        v-if="state.phase === 'leaderboard' || state.phase === 'finished'"
        class="rounded-2xl bg-white p-6 text-center text-slate-900"
      >
        <p class="text-sm text-slate-500">Score cumulé</p>
        <p class="text-5xl font-black text-fuchsia-600">{{ myScore }}</p>
        <p v-if="myRank" class="mt-2 text-slate-600">Place : {{ myRank }}</p>
      </section>
    </template>

    <p v-if="joinError && joined" class="text-center text-sm text-amber-200">{{ joinError }}</p>
  </QuizLayout>
</template>