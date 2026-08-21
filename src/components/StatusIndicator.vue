<script setup lang="ts">
import { computed } from 'vue';
import { useAgentStore } from '../store/agentStore';

const store = useAgentStore();

const stateConfig = computed(() => {
  if (store.speechState === 'speaking') {
    return { label: 'Speaking...', color: 'bg-blue-500/20 text-blue-300 border-blue-500/40 animate-pulse', dot: 'bg-blue-400' };
  }
  switch (store.currentState) {
    case 'idle':
      return { label: 'Idle', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30', dot: 'bg-emerald-400' };
    case 'listening':
      return { label: 'Listening...', color: 'bg-rose-500/10 text-rose-400 border-rose-500/30 animate-pulse', dot: 'bg-rose-400' };
    case 'thinking':
      return { label: 'Thinking...', color: 'bg-amber-500/10 text-amber-400 border-amber-500/30 animate-pulse', dot: 'bg-amber-400' };
    case 'executing':
      return { label: 'Executing Task', color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30 animate-pulse', dot: 'bg-indigo-400' };
    case 'waiting_approval':
      return { label: 'Awaiting Approval', color: 'bg-purple-500/20 text-purple-300 border-purple-500/40 animate-bounce', dot: 'bg-purple-400' };
    case 'completed':
      return { label: 'Completed', color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30', dot: 'bg-cyan-400' };
    case 'error':
      return { label: 'System Error', color: 'bg-red-500/10 text-red-400 border-red-500/30', dot: 'bg-red-400' };
    default:
      return { label: 'Unknown', color: 'bg-slate-500/10 text-slate-400 border-slate-500/30', dot: 'bg-slate-400' };
  }
});
</script>

<template>
  <div class="flex items-center gap-3">
    <!-- Online / Offline Indicator -->
    <div
      class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border bg-dark-bg/60"
      :class="store.isOnline ? 'border-emerald-500/30 text-emerald-400' : 'border-slate-700 text-slate-400'"
      title="Sidecar Connectivity Status"
    >
      <span class="w-2 h-2 rounded-full" :class="store.isOnline ? 'bg-emerald-400 shadow-sm shadow-emerald-500' : 'bg-slate-500'"></span>
      <span>{{ store.isOnline ? 'Online' : 'Offline' }}</span>
    </div>

    <!-- Active Agent State Badge -->
    <div
      class="px-3 py-1 rounded-full text-xs font-semibold border flex items-center gap-2 transition-all duration-300"
      :class="stateConfig.color"
    >
      <span class="w-2 h-2 rounded-full" :class="stateConfig.dot"></span>
      <span>{{ stateConfig.label }}</span>
    </div>

    <!-- Stop Active Task Button -->
    <button
      v-if="store.currentState === 'thinking' || store.currentState === 'executing'"
      type="button"
      class="flex items-center gap-1.5 px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-full text-xs font-bold transition-all shadow-lg animate-pulse"
      title="Click or press Escape key to cancel current task execution"
      @click="store.cancelTask"
    >
      <span>⏹️ Stop Task</span>
      <kbd class="text-[9px] bg-amber-800 px-1 rounded font-mono">Esc</kbd>
    </button>

    <!-- Stop Speaking Button -->
    <button
      v-else-if="store.speechState === 'speaking'"
      type="button"
      class="flex items-center gap-1 px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded-full text-xs font-bold transition-all shadow-lg animate-bounce"
      title="Click or press Escape key to stop assistant speaking"
      @click="store.stopSpeaking"
    >
      <span>🔇 Stop Speaking</span>
      <kbd class="text-[9px] bg-red-800 px-1 rounded font-mono">Esc</kbd>
    </button>

    <!-- Active Action Detail -->
    <span v-else-if="store.activeToolAction" class="text-xs text-dark-muted hidden md:inline truncate max-w-xs font-mono">
      {{ store.activeToolAction }}
    </span>
  </div>
</template>
