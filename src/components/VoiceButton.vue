<script setup lang="ts">
import { useAgentStore } from '../store/agentStore';

const store = useAgentStore();
</script>

<template>
  <div class="relative flex items-center">
    <!-- Active Microphone Ripple Ring -->
    <span
      v-if="store.speechState === 'listening'"
      class="absolute -inset-1 rounded-full bg-red-500/40 animate-ping"
    ></span>

    <button
      type="button"
      class="relative p-2.5 rounded-full transition-all duration-200 shadow-md flex items-center justify-center"
      :class="{
        'bg-red-600 hover:bg-red-700 text-white ring-2 ring-red-400': store.speechState === 'listening',
        'bg-amber-600 hover:bg-amber-700 text-white': store.speechState === 'processing',
        'bg-blue-600 hover:bg-blue-700 text-white animate-pulse': store.speechState === 'speaking',
        'bg-dark-border hover:bg-dark-muted/40 text-dark-text': store.speechState === 'idle',
      }"
      :title="
        store.speechState === 'listening'
          ? 'Click to stop listening'
          : store.speechState === 'processing'
          ? 'Processing audio...'
          : store.speechState === 'speaking'
          ? 'Assistant is speaking'
          : 'Click to start voice input'
      "
      @click="store.toggleListening"
    >
      <!-- Listening State Icon -->
      <svg
        v-if="store.speechState === 'listening'"
        xmlns="http://www.w3.org/2000/svg"
        class="w-5 h-5 animate-pulse"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
        />
      </svg>

      <!-- Processing State Icon -->
      <svg
        v-else-if="store.speechState === 'processing'"
        class="w-5 h-5 animate-spin text-white"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path
          class="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        ></path>
      </svg>

      <!-- Speaking State Icon -->
      <svg
        v-else-if="store.speechState === 'speaking'"
        xmlns="http://www.w3.org/2000/svg"
        class="w-5 h-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
        />
      </svg>

      <!-- Idle Microphone Icon -->
      <svg
        v-else
        xmlns="http://www.w3.org/2000/svg"
        class="w-5 h-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
        />
      </svg>
    </button>
  </div>
</template>
