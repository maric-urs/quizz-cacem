<script setup lang="ts">
import { RouterLink } from 'vue-router'

defineProps<{
  showNav?: boolean
}>()
</script>

<template>
  <div class="min-h-dvh bg-gradient-to-b from-[#4c1d95] via-[#5b21b6] to-[#312e81] px-4 py-6">
    <div class="mx-auto max-w-3xl space-y-4">
      <header class="rounded-2xl bg-white px-4 py-3 text-slate-900 shadow-lg">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h1 class="text-lg font-bold md:text-xl">
            <span class="text-fuchsia-600">Team battle</span>
          </h1>
          <nav v-if="showNav" class="flex gap-2 text-sm">
            <RouterLink to="/" class="rounded-full px-3 py-1.5 text-slate-600 hover:bg-slate-100">
              Accueil
            </RouterLink>
            <RouterLink
              to="/export"
              class="rounded-full bg-[#5b21b6] px-3 py-1.5 font-medium text-white"
            >
              CSV
            </RouterLink>
          </nav>
        </div>
      </header>
      <slot />
    </div>
  </div>
</template>