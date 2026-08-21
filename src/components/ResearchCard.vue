<template>
  <div class="mt-3 rounded-xl border border-indigo-500/30 bg-slate-900/80 p-4 shadow-lg backdrop-blur-md">
    <!-- Header -->
    <div class="flex items-center justify-between border-b border-slate-800 pb-3">
      <div class="flex items-center gap-2">
        <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        </div>
        <div>
          <h4 class="text-sm font-semibold text-slate-100">Research Results: {{ result.topic }}</h4>
          <p class="text-xs text-slate-400">{{ result.references.length }} Reference(s) Found</p>
        </div>
      </div>
      <span class="rounded-full bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-300 border border-indigo-500/20">
        Verified Sources
      </span>
    </div>

    <!-- Overall Summary -->
    <div class="my-3 text-xs leading-relaxed text-slate-300">
      {{ result.overallSummary }}
    </div>

    <!-- References List -->
    <div class="space-y-3 pt-1">
      <div
        v-for="(ref, index) in result.references"
        :key="index"
        class="group rounded-lg border border-slate-800 bg-slate-950/60 p-3 transition-all hover:border-indigo-500/40 hover:bg-slate-900/60"
      >
        <div class="flex items-start justify-between gap-2">
          <!-- Title & Link -->
          <a
            :href="ref.url"
            target="_blank"
            rel="noopener noreferrer"
            class="text-xs font-semibold text-indigo-400 hover:text-indigo-300 hover:underline flex items-center gap-1.5"
            @click.stop="openLink(ref.url)"
          >
            <span>{{ ref.title }}</span>
            <svg class="h-3 w-3 shrink-0 opacity-70 group-hover:opacity-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>

          <!-- Official Doc Badge -->
          <span
            v-if="ref.isOfficialDoc"
            class="shrink-0 rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400 border border-emerald-500/20"
          >
            ⭐ Official Doc
          </span>
        </div>

        <!-- URL Display -->
        <p class="mt-0.5 truncate text-[11px] text-slate-500 font-mono">{{ ref.url }}</p>

        <!-- Summary -->
        <p class="mt-1.5 text-xs text-slate-300 leading-relaxed">{{ ref.summary }}</p>

        <!-- Why Relevant Box -->
        <div class="mt-2 rounded border border-indigo-900/40 bg-indigo-950/30 p-2 text-[11px] text-indigo-200">
          <strong class="font-medium text-indigo-300">Why relevant:</strong> {{ ref.relevanceExplanation }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ResearchResult } from '../types';

defineProps<{
  result: ResearchResult;
}>();

const openLink = (url: string) => {
  window.open(url, '_blank', 'noopener,noreferrer');
};
</script>
