<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QuizLayout from '@/components/QuizLayout.vue'
import LeaderboardPanel from '@/components/LeaderboardPanel.vue'
import QuestionCard from '@/components/QuestionCard.vue'
import { useRoomByCode } from '@/composables/useRoomByCode'
import { supabase } from '@/lib/supabase'
import { CHOICE_LABELS } from '@/lib/choices'
import {
  computeReveal,
  createRoom,
  hostAction,
} from '@/services/quizService'

const route = useRoute()
const router = useRouter()
const codeRef = computed(() => String(route.params.code ?? ''))
const { state, roomId, loading, refresh } = useRoomByCode(codeRef)
const hostError = ref('')

const hostSecret = ref('')
const displayUrl = ref('')
const busy = ref(false)

onMounted(async () => {
  if (!codeRef.value) {
    try {
      const row = await createRoom()
      localStorage.setItem(`quizHostSecret:${row.code}`, row.host_secret)
      localStorage.setItem(`quizRoomId:${row.code}`, row.room_id)
      router.replace({ name: 'host', params: { code: row.code } })
    } catch {
      router.replace({ name: 'home' })
    }
    return
  }
  hostSecret.value = localStorage.getItem(`quizHostSecret:${codeRef.value}`) ?? ''
})

watch(
  codeRef,
  (c) => {
    hostSecret.value = localStorage.getItem(`quizHostSecret:${c}`) ?? ''
    if (c) displayUrl.value = `${window.location.origin}/ecran/${c}`
  },
  { immediate: true },
)

function playerName(id: string) {
  return state.value?.players.find((p) => p.id === id)?.name ?? '—'
}

function copyDisplayLink() {
  if (displayUrl.value) void navigator.clipboard.writeText(displayUrl.value)
}

async function runHost(action: 'start' | 'close' | 'leaderboard' | 'next') {
  const code = codeRef.value
  const secret = hostSecret.value
  if (!code || !secret || !state.value) return
  busy.value = true
  hostError.value = ''
  try {
    if (action === 'close' && roomId.value) {
      const qidx = state.value.questionIndex
      const [{ data: players }, { data: answers }] = await Promise.all([
        supabase.from('quiz_players').select('id, name, team, score').eq('room_id', roomId.value),
        supabase
          .from('quiz_answers')
          .select('player_id, question_index, choice_index, answered_at')
          .eq('room_id', roomId.value),
      ])
      const reveal = computeReveal(qidx, players ?? [], answers ?? [])
      const ok = await hostAction(code, secret, 'close', reveal)
      if (!ok) hostError.value = 'Impossible de clôturer (vérifiez que vous êtes bien l’animateur).'
    } else {
      const ok = await hostAction(code, secret, action)
      if (!ok) hostError.value = 'Action refusée. Recréez la salle depuis ce téléphone.'
    }
    await refresh()
  } catch {
    hostError.value = 'Erreur réseau. Réessayez.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <QuizLayout badge="Console animateur">
    <section class="rounded-2xl bg-white p-4 text-slate-900 shadow-lg">
      <p class="text-xs font-bold uppercase text-slate-500">Code salle</p>
      <p class="text-4xl font-black tracking-[0.25em] text-fuchsia-600">{{ codeRef || '…' }}</p>
      <p v-if="!hostSecret" class="mt-2 text-sm text-amber-700">
        Secret animateur absent — recréez la partie depuis cet appareil.
      </p>
      <p class="mt-3 text-xs text-slate-500">Grand écran</p>
      <p class="break-all text-sm text-violet-700">{{ displayUrl }}</p>
      <button type="button" class="mt-1 text-sm text-fuchsia-600 underline" @click="copyDisplayLink">
        Copier le lien projection
      </button>
    </section>

    <p v-if="loading && !state" class="text-center text-white/70">Synchronisation…</p>
    <p v-if="hostError" class="text-center text-sm text-amber-200">{{ hostError }}</p>

    <template v-if="state">
      <LeaderboardPanel
        v-if="state.phase === 'lobby'"
        :players="state.players"
        title="Joueurs inscrits"
        light
      />

      <template v-if="state.phase === 'question' && state.currentQuestion">
        <QuestionCard
          :title="state.currentQuestion.title"
          :body="state.currentQuestion.body"
          :choices="state.currentQuestion.choices"
        />
        <p class="text-center text-white/80">
          Réponses : {{ state.answersReceived }} / {{ state.players.length }}
        </p>
      </template>

      <template v-if="state.phase === 'reveal' && state.reveal && state.currentQuestion">
        <QuestionCard
          :title="state.currentQuestion.title"
          :body="state.currentQuestion.body"
          :choices="state.currentQuestion.choices"
          :correct-index="state.reveal.correctIndex"
        />
        <ul class="mt-3 space-y-1 rounded-xl bg-white/10 p-3 text-sm text-white">
          <li v-for="a in state.reveal.answers" :key="a.playerId" class="flex justify-between">
            <span>{{ playerName(a.playerId) }}</span>
            <span>
              <template v-if="a.choiceIndex >= 0">{{ CHOICE_LABELS[a.choiceIndex] }}</template>
              · {{ a.correct ? `+${a.pointsEarned}` : '0' }}
            </span>
          </li>
        </ul>
      </template>

      <LeaderboardPanel
        v-if="state.phase === 'leaderboard' || state.phase === 'finished'"
        :players="state.players"
        :title="state.phase === 'finished' ? 'Podium final' : 'Classement'"
        light
      />
    </template>

    <footer
      v-if="state && hostSecret"
      class="sticky bottom-2 flex flex-wrap gap-2 rounded-2xl bg-slate-950/80 p-3 backdrop-blur"
    >
      <button
        v-if="state.phase === 'lobby'"
        type="button"
        class="flex-1 rounded-full bg-emerald-500 py-3 font-bold text-slate-900 disabled:opacity-40"
        :disabled="busy || state.players.length === 0"
        @click="runHost('start')"
      >
        Lancer la battle
      </button>
      <button
        v-if="state.phase === 'question'"
        type="button"
        class="flex-1 rounded-full bg-amber-400 py-3 font-bold text-slate-900"
        :disabled="busy"
        @click="runHost('close')"
      >
        Clôturer les réponses
      </button>
      <button
        v-if="state.phase === 'reveal'"
        type="button"
        class="flex-1 rounded-full bg-white py-3 font-bold text-fuchsia-700"
        :disabled="busy"
        @click="runHost('leaderboard')"
      >
        Classement
      </button>
      <button
        v-if="state.phase === 'leaderboard'"
        type="button"
        class="flex-1 rounded-full bg-violet-500 py-3 font-bold text-white"
        :disabled="busy"
        @click="runHost('next')"
      >
        Question suivante
      </button>
    </footer>
  </QuizLayout>
</template>