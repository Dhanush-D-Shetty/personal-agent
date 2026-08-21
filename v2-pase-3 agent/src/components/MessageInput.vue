<script setup lang="ts">
import { ref, watch } from 'vue';
import { useAgentStore } from '../store/agentStore';
import VoiceButton from './VoiceButton.vue';

const store = useAgentStore();
const inputText = ref('');

// Auto populate text input if voice transcription completes
watch(() => store.transcribedText, (newText) => {
  if (newText) {
    inputText.value = newText;
  }
});

function handleSubmit() {
  if (!inputText.value.trim() || store.currentState === 'thinking' || store.currentState === 'executing') return;
  const text = inputText.value;
  inputText.value = '';
  store.handleUserCommand(text);
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <!-- Live Transcription Preview Bar (if active) -->
    <div
      v-if="store.transcribedText || store.currentState === 'listening'"
      class="bg-dark-card border border-rose-500/30 rounded-lg p-2.5 flex items-center justify-between text-xs"
    >
      <div class="flex items-center gap-2 text-rose-400">
        <span class="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
        <span class="font-mono">{{ store.transcribedText || 'Listening to your voice command...' }}</span>
      </div>
      <button
        type="button"
        class="text-[10px] text-dark-muted hover:text-dark-text underline"
        @click="store.transcribedText = ''"
      >
        Clear
      </button>
    </div>

    <!-- Form Input Row -->
    <form class="p-2 bg-dark-card border border-dark-border rounded-xl flex items-center gap-2 shadow-md" @submit.prevent="handleSubmit">
      <VoiceButton />

      <input
        v-model="inputText"
        type="text"
        placeholder="Type a command (e.g. 'search release notes' or 'checkout feature branch')..."
        class="flex-1 bg-transparent text-sm text-dark-text placeholder-dark-muted px-2 py-1.5 focus:outline-none"
        :disabled="store.currentState === 'thinking' || store.currentState === 'executing'"
      />

      <button
        type="submit"
        class="bg-brand-600 hover:bg-brand-500 text-white font-medium text-xs px-4 py-2 rounded-lg disabled:opacity-40 transition-colors flex items-center gap-1.5 shadow-sm"
        :disabled="!inputText.trim() || store.currentState === 'thinking' || store.currentState === 'executing'"
      >
        <span>Send</span>
        <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
          <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
        </svg>
      </button>
    </form>
  </div>
</template>
