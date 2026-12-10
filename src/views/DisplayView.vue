<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import LeaderboardPanel from '@/components/LeaderboardPanel.vue'
import QuestionCard from '@/components/QuestionCard.vue'
import { useRoomByCode } from '@/composables/useRoomByCode'
import { CHOICE_LABELS } from '@/lib/choices'

const route = useRoute()
const codeRef = computed(() => String(route.params.code ?? ''))
const { state, loading } = useRoomByCode(codeRef)

function playerName(id: string) {
  return state.value?.players.find((p) => p.id === id)?.name ?? '—'
}
</script>

<template>
  <main
    class="min-h-dvh bg-gradient-to-br from-[#312e81] via-[#5b21b6] to-fuchsia-700 p-6 md:p-10 text-white"
  >
    <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="text-sm uppercase tracking-widest text-white/70">Séminaire ENAC · CACEM</p>
        <h1 class="text-3xl font-black md:text-5xl">
          Team battle : <span class="text-amber-300">Qui sera le champion</span>
        </h1>
        <p v-if="state" class="mt-2 text-lg text-white/80">{{ state.quizTitle }}</p>
      </div>
      <div class="rounded-2xl bg-white/10 px-6 py-3 text-right backdrop-blur">
        <p class="text-xs uppercase text-white/60">Code salle</p>
        <p class="text-5xl font-black tracking-widest">{{ codeRef }}</p>
      </div>
    </header>

    <p v-if="loading && !state" class="text-center text-xl">Connexion Supabase…</p>

    <template v-if="state">
      <section
        v-if="state.phase === 'lobby'"
        class="flex min-h-[50vh] flex-col items-center justify-center text-center"
      >
        <p class="text-5xl font-black md:text-7xl">Prêt pour la battle ?</p>
        <p class="mt-4 text-2xl">{{ state.players.length }} participants</p>
        <div class="mt-8 flex max-w-5xl flex-wrap justify-center gap-3">
          <span
            v-for="p in state.players"
            :key="p.id"
            class="rounded-full bg-white/15 px-5 py-2 text-lg"
          >
            {{ p.name }} <span class="text-sm text-white/60">· {{ p.team }}</span>
          </span>
        </div>
      </section>

      <section v-if="state.phase === 'question' && state.currentQuestion">
        <p class="mb-3 text-xl">
          Question {{ state.questionIndex + 1 }} / {{ state.totalQuestions }}
          <span class="ml-4 rounded-full bg-white/20 px-3 py-1 text-base">
            {{ state.answersReceived }} réponses
          </span>
        </p>
        <div class="rounded-3xl bg-white p-6 text-slate-900 shadow-2xl">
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
        class="grid gap-8 lg:grid-cols-2"
      >
        <QuestionCard
          large
          :title="state.currentQuestion.title"
          :body="state.currentQuestion.body"
          :choices="state.currentQuestion.choices"
          :correct-index="state.reveal.correctIndex"
        />
        <div>
          <h2 class="mb-4 text-3xl font-bold text-emerald-300">Points attribués</h2>
          <ul class="space-y-2 text-xl">
            <li
              v-for="a in state.reveal.answers.filter((x) => x.correct)"
              :key="a.playerId"
              class="flex justify-between rounded-xl bg-emerald-500/20 px-4 py-2"
            >
              <span>{{ playerName(a.playerId) }}</span>
              <span class="font-bold text-amber-300">+{{ a.pointsEarned }}</span>
            </li>
          </ul>
          <p v-if="state.reveal.explanation" class="mt-6 text-2xl leading-snug text-cyan-100">
            {{ state.reveal.explanation }}
          </p>
        </div>
      </section>

      <section
        v-if="state.phase === 'leaderboard' || state.phase === 'finished'"
        class="mx-auto max-w-3xl"
      >
        <LeaderboardPanel
          large
          :players="state.players"
          :title="state.phase === 'finished' ? '🏆 Classement final' : 'Classement'"
        />
        <p
          v-if="state.phase === 'finished' && state.players[0]"
          class="mt-8 text-center text-5xl font-black text-amber-300"
        >
          Champion : {{ state.players[0].name }}
        </p>
      </section>

      <footer
        v-if="state.phase === 'question'"
        class="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-6 py-2 text-lg"
      >
        Répondez sur votre téléphone · {{ CHOICE_LABELS.join(' · ') }}
      </footer>
    </template>
  </main>
</template>