<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import LeaderboardPanel from '@/components/LeaderboardPanel.vue'
import QuestionCard from '@/components/QuestionCard.vue'
import { useRoomByCode } from '@/composables/useRoomByCode'

const route = useRoute()
const codeRef = computed(() => String(route.params.code ?? ''))
const { state, loading } = useRoomByCode(codeRef, 'display')

function playerName(id: string) {
  return state.value?.players.find((p) => p.id === id)?.name ?? '—'
}
</script>

<template>
  <main
    class="min-h-dvh bg-gradient-to-br from-[#312e81] via-[#5b21b6] to-fuchsia-700 p-6 text-white md:p-8"
  >
    <header class="mb-6 flex items-end justify-between gap-4">
      <h1 class="text-2xl font-black md:text-4xl">Team battle</h1>
      <p class="text-5xl font-black tracking-widest">{{ codeRef }}</p>
    </header>

    <p v-if="loading && !state" class="text-center text-white/70">…</p>

    <template v-if="state">
      <section
        v-if="state.phase === 'lobby'"
        class="flex min-h-[50vh] flex-col items-center justify-center text-center"
      >
        <p class="text-4xl font-black md:text-6xl">En attente</p>
        <p class="mt-4 text-2xl">{{ state.players.length }} joueurs</p>
      </section>

      <section v-if="state.phase === 'question' && state.currentQuestion">
        <p class="mb-3 text-lg">
          {{ state.questionIndex + 1 }} / {{ state.totalQuestions }}
          <span class="ml-3 opacity-70">{{ state.answersReceived }} rép.</span>
        </p>
        <div class="rounded-2xl bg-white p-5 text-slate-900">
          <QuestionCard
            large
            :title="state.currentQuestion.title"
            :body="state.currentQuestion.body"
            :choices="state.currentQuestion.choices"
          />
        </div>
      </section>

      <section
        v-if="state.phase === 'reveal' && state.reveal && state.currentQuestion"
        class="grid gap-6 lg:grid-cols-2"
      >
        <div class="rounded-2xl bg-white p-4 text-slate-900">
          <QuestionCard
            large
            :title="state.currentQuestion.title"
            :body="state.currentQuestion.body"
            :choices="state.currentQuestion.choices"
            :correct-index="state.reveal.correctIndex"
          />
        </div>
        <div>
          <ul class="space-y-2 text-lg">
            <li
              v-for="a in state.reveal.answers.filter((x) => x.correct)"
              :key="a.playerId"
              class="flex justify-between rounded-xl bg-white/10 px-4 py-2"
            >
              <span>{{ playerName(a.playerId) }}</span>
              <span class="font-bold text-amber-300">+{{ a.pointsEarned }}</span>
            </li>
          </ul>
          <p v-if="state.reveal.explanation" class="mt-4 text-lg text-cyan-100">
            {{ state.reveal.explanation }}
          </p>
        </div>
      </section>

      <section v-if="state.phase === 'leaderboard' || state.phase === 'finished'" class="max-w-3xl">
        <LeaderboardPanel
          large
          :players="state.players"
          :title="state.phase === 'finished' ? 'Podium' : 'Classement'"
        />
      </section>
    </template>
  </main>
</template>