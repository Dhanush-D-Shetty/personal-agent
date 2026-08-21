<script setup lang="ts">
import { useAgentStore } from '../store/agentStore';

const store = useAgentStore();
</script>

<template>
  <div class="bg-dark-card border border-dark-border rounded-xl p-4 flex flex-col h-full overflow-hidden shadow-sm">
    <div class="flex items-center justify-between mb-3">
      <h3 class="text-xs font-bold uppercase tracking-wider text-dark-muted">Audit & Activity Log</h3>
      <span class="text-[10px] text-dark-muted font-mono">{{ store.logs.length }} events</span>
    </div>

    <div class="flex-1 overflow-y-auto space-y-2 font-mono text-xs pr-1">
      <div
        v-for="log in store.logs"
        :key="log.id"
        class="p-2 rounded bg-dark-bg/60 border border-dark-border/40 flex items-start gap-2"
      >
        <span
          :class="[
            'text-[10px] uppercase font-bold px-1.5 py-0.5 rounded',
            log.level === 'error' ? 'bg-rose-500/20 text-rose-400' :
            log.level === 'warn' ? 'bg-amber-500/20 text-amber-400' :
            'bg-slate-700 text-slate-300'
          ]"
        >
          {{ log.level }}
        </span>
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between text-dark-muted text-[10px] mb-0.5">
            <span>{{ log.source }}</span>
            <span>{{ log.timestamp }}</span>
          </div>
          <p class="text-dark-text truncate">{{ log.message }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
