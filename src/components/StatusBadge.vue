<script setup lang="ts">
import { computed } from 'vue';
import { useAgentStore } from '../store/agentStore';

const store = useAgentStore();

const badgeStyle = computed(() => {
  switch (store.status) {
    case 'idle':
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    case 'thinking':
      return 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse';
    case 'executing':
      return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 animate-pulse';
    case 'error':
      return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
    default:
      return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
  }
});
</script>

<template>
  <div class="flex items-center gap-3">
    <div :class="['px-3 py-1 text-xs font-semibold rounded-full border flex items-center gap-2', badgeStyle]">
      <span class="w-2 h-2 rounded-full bg-current"></span>
      <span class="capitalize">{{ store.status }}</span>
    </div>
    <span v-if="store.activeToolAction" class="text-xs text-dark-muted truncate max-w-xs">
      {{ store.activeToolAction }}
    </span>
  </div>
</template>
