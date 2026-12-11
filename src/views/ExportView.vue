<script setup lang="ts">
import { ref } from 'vue'
import QuizLayout from '@/components/QuizLayout.vue'
import { buildResultsCsv, downloadCsv, type ExportPayload } from '@/lib/csvExport'
import { supabase } from '@/lib/supabase'

const roomCode = ref('')
const exportPin = ref('')
const error = ref('')
const loading = ref(false)

async function download() {
  error.value = ''
  const code = roomCode.value.trim()
  const pin = exportPin.value.trim()
  if (code.length < 4) {
    error.value = 'Indiquez le code salle à 4 chiffres.'
    return
  }
  if (!pin) {
    error.value = 'Indiquez le code export.'
    return
  }
  loading.value = true
  try {
    const { data, error: rpcError } = await supabase.rpc('quiz_export_results', {
      p_code: code,
      p_pin: pin,
    })
    if (rpcError) {
      if (rpcError.message.includes('INVALID_PIN')) {
        error.value = 'Code export incorrect.'
      } else if (rpcError.message.includes('ROOM_NOT_FOUND')) {
        error.value = 'Salle introuvable.'
      } else {
        error.value = 'Export impossible.'
      }
      return
    }
    const payload = data as ExportPayload
    const csv = buildResultsCsv(payload)
    downloadCsv(`quiz-cacem-${payload.code}.csv`, csv)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <QuizLayout badge="Export résultats (organisateur)">
    <section class="rounded-3xl bg-white p-6 text-slate-900 shadow-xl">
      <h2 class="text-xl font-bold text-fuchsia-700">Télécharger le CSV</h2>
      <p class="mt-2 text-sm text-slate-600">
        Réservé aux organisateurs : saisissez le
        <strong>code export</strong> (fourni par l’équipe CACEM) et le code de la salle jouée.
      </p>

      <div class="mt-6 space-y-4">
        <div>
          <label class="text-xs font-bold uppercase text-slate-500">Code export</label>
          <input
            v-model="exportPin"
            type="password"
            autocomplete="off"
            placeholder="Code organisateur"
            class="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3"
            @keyup.enter="download"
          />
        </div>
        <div>
          <label class="text-xs font-bold uppercase text-slate-500">Code salle (4 chiffres)</label>
          <input
            v-model="roomCode"
            inputmode="numeric"
            maxlength="4"
            placeholder="Ex. 4829"
            class="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 font-bold tracking-widest"
            @keyup.enter="download"
          />
        </div>
        <button
          type="button"
          class="w-full rounded-full bg-[#5b21b6] py-3 font-bold text-white disabled:opacity-50"
          :disabled="loading"
          @click="download"
        >
          {{ loading ? 'Préparation…' : 'Télécharger le fichier CSV' }}
        </button>
        <p v-if="error" class="text-center text-sm text-rose-600">{{ error }}</p>
      </div>
    </section>
  </QuizLayout>
</template>