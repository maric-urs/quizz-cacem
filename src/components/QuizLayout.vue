<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { QUIZ_TITLE } from '@shared/questions'

import { computed } from 'vue'

defineProps<{
  badge?: string
  showNav?: boolean
}>()

const supabaseProjectRef = computed(() => {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  if (!url) return ''
  const match = url.match(/https:\/\/([^.]+)\.supabase\.co/)
  return match?.[1] ?? ''
})

const supabaseDashboardUrl = computed(() =>
  supabaseProjectRef.value
    ? `https://supabase.com/dashboard/project/${supabaseProjectRef.value}`
    : 'https://supabase.com/dashboard',
)
</script>

<template>
  <div class="min-h-dvh bg-gradient-to-b from-[#4c1d95] via-[#5b21b6] to-[#312e81] px-4 py-6">
    <div class="mx-auto max-w-3xl space-y-5">
      <header class="rounded-3xl bg-white p-5 text-slate-900 shadow-xl">
        <div class="flex flex-wrap items-center gap-2">
          <span
            class="rounded-full bg-[#4c1d95] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white"
          >
            Séminaire ENAC des assistant(e)s — 17/12/2026
          </span>
          <span
            v-if="badge"
            class="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800"
          >
            {{ badge }}
          </span>
        </div>
        <h1 class="mt-4 text-2xl font-extrabold leading-tight md:text-3xl">
          Team battle :
          <span class="text-fuchsia-600">Qui sera le champion</span>
        </h1>
        <p class="mt-2 text-sm text-slate-600">
          Quiz multijoueur synchronisé en temps réel · Le grand défi de la CACEM
        </p>
        <nav v-if="showNav" class="mt-4 flex flex-wrap gap-2">
          <RouterLink
            to="/"
            class="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Accueil
          </RouterLink>
          <a
            :href="supabaseDashboardUrl"
            target="_blank"
            rel="noopener"
            class="rounded-full bg-[#5b21b6] px-4 py-2 text-sm font-medium text-white"
          >
            Supabase · {{ supabaseProjectRef || 'non configuré' }}
          </a>
        </nav>
        <p v-else class="mt-1 text-xs text-slate-500">{{ QUIZ_TITLE }}</p>
      </header>
      <slot />
    </div>
  </div>
</template>