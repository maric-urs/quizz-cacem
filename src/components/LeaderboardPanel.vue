<script setup lang="ts">
import type { Player } from '@shared/types'

defineProps<{
  players: Player[]
  large?: boolean
  light?: boolean
  title?: string
}>()
</script>

<template>
  <section
    class="rounded-2xl border p-4"
    :class="
      light
        ? 'border-slate-200 bg-white text-slate-900 shadow'
        : 'border-white/10 bg-white/5 text-white backdrop-blur'
    "
  >
    <h2 class="mb-3 font-semibold" :class="large ? 'text-2xl' : 'text-lg'">
      {{ title ?? 'Classement' }}
    </h2>
    <ol class="space-y-2">
      <li
        v-for="(p, i) in players"
        :key="p.id"
        class="flex items-center justify-between rounded-xl px-3 py-2"
        :class="
          i === 0
            ? light
              ? 'bg-amber-50 ring-1 ring-amber-200'
              : 'bg-amber-400/20 ring-1 ring-amber-300/40'
            : light
              ? 'bg-slate-50'
              : 'bg-black/20'
        "
      >
        <span class="flex min-w-0 flex-col" :class="large ? 'text-xl' : 'text-base'">
          <span class="flex items-center gap-2">
            <span class="w-8 text-center font-bold opacity-60">{{ i + 1 }}</span>
            <span class="truncate">{{ p.name }}</span>
          </span>
          <span class="ml-10 text-xs opacity-70">{{ p.team }}</span>
        </span>
        <span
          class="font-bold tabular-nums text-amber-500"
          :class="large ? 'text-2xl' : 'text-lg'"
        >
          {{ p.score }}
        </span>
      </li>
    </ol>
  </section>
</template>