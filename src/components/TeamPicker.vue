<script setup lang="ts">
import { TEAMS } from '@/lib/teams'

const team = defineModel<string>({ required: true })
</script>

<template>
  <div>
    <p class="mb-2 text-xs font-bold uppercase tracking-wide text-white/80">Votre équipe</p>
    <div class="mb-2 grid grid-cols-2 gap-2">
      <button
        v-for="t in TEAMS"
        :key="t.id"
        type="button"
        class="rounded-full px-3 py-2 text-sm font-semibold text-white shadow"
        :class="[t.class, team === t.label ? 'ring-4 ring-white/70' : 'opacity-90']"
        @click="team = t.label"
      >
        {{ t.label }}
      </button>
    </div>
    <input
      v-model="team"
      type="text"
      class="w-full rounded-xl border-0 bg-white/95 px-4 py-3 text-slate-900"
      placeholder="Ou saisir le nom d'équipe"
    />
  </div>
</template>