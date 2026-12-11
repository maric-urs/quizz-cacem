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
    error.value = 'Code salle requis.'
    return
  }
  if (!pin) {
    error.value = 'Code export requis.'
    return
  }
  loading.value = true
  try {
    const { data, error: rpcError } = await supabase.rpc('quiz_export_results', {
      p_code: code,
      p_pin: pin,
    })
    if (rpcError) {
      if (rpcError.message.includes('INVALID_PIN')) error.value = 'Code export incorrect.'
      else if (rpcError.message.includes('ROOM_NOT_FOUND')) error.value = 'Salle introuvable.'
      else error.value = 'Export impossible.'
      return
    }
    const payload = data as ExportPayload
    downloadCsv(`quiz-${payload.code}.csv`, buildResultsCsv(payload))
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <QuizLayout>
    <section class="rounded-2xl bg-white p-5 text-slate-900">
      <h2 class="text-lg font-bold">Export CSV</h2>
      <div class="mt-4 space-y-3">
        <input
          v-model="exportPin"
          type="password"
          autocomplete="off"
          placeholder="Code export"
          class="w-full rounded-xl border border-slate-200 px-4 py-3"
        />
        <input
          v-model="roomCode"
          inputmode="numeric"
          maxlength="4"
          placeholder="Code salle"
          class="w-full rounded-xl border border-slate-200 px-4 py-3 font-bold tracking-widest"
        />
        <button
          type="button"
          class="w-full rounded-full bg-[#5b21b6] py-3 font-bold text-white disabled:opacity-50"
          :disabled="loading"
          @click="download"
        >
          {{ loading ? '…' : 'Télécharger' }}
        </button>
        <p v-if="error" class="text-center text-sm text-rose-600">{{ error }}</p>
      </div>
    </section>
  </QuizLayout>
</template>