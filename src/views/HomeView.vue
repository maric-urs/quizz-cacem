<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import QuizLayout from '@/components/QuizLayout.vue'
import TeamPicker from '@/components/TeamPicker.vue'
import { DEFAULT_TEAM } from '@/lib/teams'
import { supabase } from '@/lib/supabase'
import { createRoom } from '@/services/quizService'

const router = useRouter()
const supabaseOk = ref<boolean | null>(null)

void supabase
  .from('quiz_rooms')
  .select('id', { count: 'exact', head: true })
  .then(({ error }) => {
    supabaseOk.value = !error
  })
const joinCode = ref('')
const name = ref('')
const team = ref(DEFAULT_TEAM)
const error = ref('')
const loadingHost = ref(false)

async function createGame() {
  error.value = ''
  loadingHost.value = true
  try {
    const row = await createRoom()
    localStorage.setItem(`quizHostSecret:${row.code}`, row.host_secret)
    localStorage.setItem(`quizRoomId:${row.code}`, row.room_id)
    router.push({ name: 'host', params: { code: row.code } })
  } catch {
    error.value = 'Impossible de créer la partie Supabase.'
  } finally {
    loadingHost.value = false
  }
}

function joinPlayer() {
  const code = joinCode.value.trim()
  if (code.length < 4) {
    error.value = 'Code salle à 4 chiffres requis.'
    return
  }
  if (!name.value.trim()) {
    error.value = 'Indiquez votre prénom ou pseudo.'
    return
  }
  router.push({
    name: 'player',
    params: { code },
    query: { name: name.value.trim(), team: team.value },
  })
}
</script>

<template>
  <QuizLayout
    :badge="
      supabaseOk === null
        ? 'Connexion Supabase…'
        : supabaseOk
          ? 'Supabase connecté · 10 questions · 1 000 à 250 pts'
          : 'Supabase non connecté — vérifiez VITE_SUPABASE_*'
    "
    show-nav
  >
    <section
      class="rounded-3xl bg-gradient-to-br from-fuchsia-600 to-[#5b21b6] p-6 text-white shadow-2xl"
    >
      <div class="mb-4 flex items-center justify-between gap-2">
        <span class="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase">
          Espace participant
        </span>
        <span class="text-sm font-medium">10 Questions · 1 000 à 250 pts</span>
      </div>

      <h2 class="mb-4 text-2xl font-extrabold">Rejoindre la battle en direct</h2>

      <div class="space-y-4">
        <div>
          <label class="text-xs font-bold uppercase text-white/80">Code salle à 4 chiffres</label>
          <input
            v-model="joinCode"
            inputmode="numeric"
            maxlength="4"
            placeholder="Ex. 4829"
            class="mt-1 w-full rounded-xl border-0 bg-white px-4 py-3 text-lg font-bold tracking-widest text-slate-900"
          />
          <p class="mt-1 text-xs text-white/70">Affiché sur l’écran géant · porté par l’animateur</p>
        </div>

        <div>
          <label class="text-xs font-bold uppercase text-white/80">Votre prénom ou pseudo</label>
          <input
            v-model="name"
            maxlength="24"
            placeholder="Ex. Marie-Line, Sandrine, Élodie…"
            class="mt-1 w-full rounded-xl border-0 bg-white px-4 py-3 text-slate-900"
          />
        </div>

        <TeamPicker v-model="team" />

        <button
          type="button"
          class="w-full rounded-full bg-white py-4 text-lg font-bold text-fuchsia-700 shadow-lg"
          @click="joinPlayer"
        >
          Entrer dans la battle →
        </button>
      </div>
    </section>

    <section class="rounded-3xl border border-white/15 bg-white/10 p-5 text-white backdrop-blur">
      <h3 class="text-lg font-bold">Animateur · écran maître</h3>
      <p class="mt-2 text-sm text-white/80">
        Créez la salle, pilotez depuis votre téléphone et projetez
        <code class="rounded bg-black/30 px-1">/ecran/CODE</code>.
      </p>
      <button
        type="button"
        class="mt-4 w-full rounded-full bg-amber-400 py-3 font-bold text-slate-900 disabled:opacity-50"
        :disabled="loadingHost"
        @click="createGame"
      >
        {{ loadingHost ? 'Création…' : 'Créer une battle (animateur)' }}
      </button>
    </section>

    <p v-if="error" class="text-center text-sm font-medium text-amber-200">{{ error }}</p>
  </QuizLayout>
</template>