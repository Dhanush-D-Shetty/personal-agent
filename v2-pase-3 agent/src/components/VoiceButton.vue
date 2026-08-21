<script setup lang="ts">
import { useAgentStore } from '../store/agentStore';

const store = useAgentStore();
</script>

<template>
  <button
    type="button"
    class="relative p-2.5 rounded-lg border transition-all duration-200 flex items-center justify-center"
    :class="[
      store.currentState === 'listening'
        ? 'bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-600/30'
        : 'bg-dark-bg/80 text-dark-muted hover:text-dark-text border-dark-border hover:bg-slate-800'
    ]"
    title="Toggle Voice Input (Speech-to-Text)"
    @click="store.toggleListening"
  >
    <!-- Pulse Ring when listening -->
    <span
      v-if="store.currentState === 'listening'"
      class="absolute inset-0 rounded-lg bg-rose-500 animate-ping opacity-30"
    ></span>

    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
      />
    </svg>
  </button>
</template>
