<script setup lang="ts">
import { CHOICE_LABELS } from '@/lib/choices'

defineProps<{
  title: string
  body: string[]
  choices: string[]
  large?: boolean
  highlightIndex?: number | null
  correctIndex?: number | null
}>()
</script>

<template>
  <article class="space-y-4">
    <header>
      <p class="text-sm font-medium uppercase tracking-wide text-cyan-300/90">{{ title }}</p>
      <ul class="mt-3 space-y-2" :class="large ? 'text-2xl md:text-3xl' : 'text-base'">
        <li v-for="(line, i) in body" :key="i" class="leading-snug">{{ line }}</li>
      </ul>
    </header>
    <ul class="grid gap-3" :class="large ? 'md:grid-cols-2' : 'grid-cols-1'">
      <li
        v-for="(choice, i) in choices"
        :key="i"
        class="rounded-xl border px-4 py-3"
        :class="[
          large ? 'text-xl md:text-2xl' : 'text-sm',
          correctIndex === i
            ? 'border-emerald-400 bg-emerald-500/20'
            : highlightIndex === i
              ? 'border-white/40 bg-white/10'
              : 'border-white/10 bg-black/20',
        ]"
      >
        <span class="mr-2 font-bold text-cyan-300">{{ CHOICE_LABELS[i] }}.</span>
        {{ choice }}
      </li>
    </ul>
  </article>
</template>