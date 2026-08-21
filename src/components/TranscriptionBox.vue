<script setup lang="ts">
import { ref } from 'vue';
import { useAgentStore } from '../store/agentStore';

const store = useAgentStore();
const copied = ref(false);

function copyToClipboard() {
  if (!store.transcribedText) return;
  navigator.clipboard.writeText(store.transcribedText);
  copied.value = true;
  setTimeout(() => {
    copied.value = false;
  }, 2000);
}
</script>

<template>
  <div class="bg-dark-card border border-dark-border rounded-xl p-4 shadow-sm">
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2">
        <span class="text-xs font-bold uppercase tracking-wider text-brand-500">Live Voice Transcription</span>
        <span v-if="store.isListening" class="flex h-2 w-2 relative">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
        </span>
      </div>
      <button
        class="text-xs px-2.5 py-1 rounded bg-dark-border hover:bg-slate-700 text-dark-text disabled:opacity-40 transition-colors flex items-center gap-1"
        :disabled="!store.transcribedText"
        @click="copyToClipboard"
      >
        <span v-if="copied" class="text-emerald-400 font-medium">Copied!</span>
        <span v-else>Copy Text</span>
      </button>
    </div>
    <div class="min-h-[48px] bg-dark-bg/60 border border-dark-border/60 rounded-lg p-3 text-sm text-dark-text font-mono overflow-y-auto max-h-24">
      <span v-if="store.transcribedText">{{ store.transcribedText }}</span>
      <span v-else class="text-dark-muted italic font-sans text-xs">Voice input transcription will appear here in real-time...</span>
    </div>
  </div>
</template>
