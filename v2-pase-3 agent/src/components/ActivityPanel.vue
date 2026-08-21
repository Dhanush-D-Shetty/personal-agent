<script setup lang="ts">
import { useAgentStore } from '../store/agentStore';
import ActivityItem from './ActivityItem.vue';

const store = useAgentStore();
</script>

<template>
  <aside class="bg-dark-card border border-dark-border rounded-xl p-4 flex flex-col h-full overflow-hidden shadow-sm">
    <div class="flex items-center justify-between pb-3 border-b border-dark-border mb-3">
      <div class="flex items-center gap-2">
        <span class="w-2 h-2 rounded-full bg-brand-500"></span>
        <h3 class="text-xs font-bold uppercase tracking-wider text-dark-text">Activity & Tool Monitor</h3>
      </div>
      <span class="text-[10px] text-dark-muted font-mono px-2 py-0.5 bg-dark-bg rounded border border-dark-border">
        {{ store.activities.length }} events
      </span>
    </div>

    <!-- Live Execution Status Bar -->
    <div
      v-if="store.currentState === 'executing'"
      class="p-2.5 mb-3 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center gap-2 text-xs text-indigo-300 animate-pulse"
    >
      <span class="w-2 h-2 rounded-full bg-indigo-400"></span>
      <span class="font-mono">Active Tool: {{ store.activeToolAction }}</span>
    </div>

    <!-- Activity Stream list -->
    <div class="flex-1 overflow-y-auto space-y-2 pr-1">
      <ActivityItem
        v-for="act in store.activities"
        :key="act.id"
        :activity="act"
      />
    </div>
  </aside>
</template>
