<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { useAgentStore } from '../store/agentStore';
import VoiceButton from './VoiceButton.vue';
import ChatMessage from './ChatMessage.vue';

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'expand'): void;
}>();

const store = useAgentStore();
const miniInput = ref('');
const chatScrollContainer = ref<HTMLDivElement | null>(null);

function scrollToBottom() {
  nextTick(() => {
    if (chatScrollContainer.value) {
      chatScrollContainer.value.scrollTop = chatScrollContainer.value.scrollHeight;
    }
  });
}

watch(
  () => store.messages.length,
  () => {
    scrollToBottom();
  }
);

// Sync transcribed speech text into mini input
watch(
  () => store.transcribedText,
  (newText) => {
    if (newText) {
      miniInput.value = newText;
    }
  }
);

function handleMiniSubmit() {
  if (!miniInput.value.trim()) return;
  store.handleUserCommand(miniInput.value);
  miniInput.value = '';
}
</script>

<template>
  <div class="bg-dark-card/95 border border-brand-500/60 rounded-2xl w-88 max-w-[92vw] shadow-2xl p-3 flex flex-col gap-2 font-sans animate-fade-in text-dark-text backdrop-blur-xl">
    <!-- Header: Assistant Avatar, Title, Expand & Close Actions -->
    <div class="flex items-center justify-between pb-2 border-b border-dark-border/80">
      <div class="flex items-center gap-2">
        <!-- Assistant Avatar -->
        <div class="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-indigo-700 flex items-center justify-center font-bold text-white text-xs shadow-md shadow-brand-500/20">
          AI
        </div>
        <div>
          <div class="flex items-center gap-1.5 text-xs font-bold text-dark-text leading-tight">
            <span>Companion Assistant</span>
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          </div>
          <p class="text-[10px] text-dark-muted">Synced Gemini Runtime</p>
        </div>
      </div>

      <div class="flex items-center gap-1">
        <!-- Expand Button (Opens Main Application Window) -->
        <button
          type="button"
          class="text-dark-muted hover:text-white hover:bg-dark-bg p-1 rounded-lg border border-dark-border text-xs flex items-center gap-1 transition-colors"
          title="Expand to Full Assistant Application"
          @click="emit('expand')"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
        </button>

        <!-- Close Button -->
        <button
          type="button"
          class="text-dark-muted hover:text-white hover:bg-dark-bg p-1 rounded-lg border border-dark-border text-xs transition-colors"
          title="Close Mini Panel"
          @click="emit('close')"
        >
          ✕
        </button>
      </div>
    </div>

    <!-- Active Voice / Execution Control Banner -->
    <div v-if="store.speechState === 'speaking'" class="flex items-center justify-between px-2.5 py-1 bg-blue-950/60 border border-blue-800/60 rounded-xl text-xs text-blue-300">
      <span class="font-medium animate-pulse text-[11px]">Speaking response...</span>
      <button
        type="button"
        class="bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] px-2 py-0.5 rounded-md transition-colors"
        @click="store.stopSpeaking"
      >
        🔇 Stop
      </button>
    </div>

    <div v-else-if="store.currentState === 'thinking' || store.currentState === 'executing'" class="flex items-center justify-between px-2.5 py-1 bg-amber-950/60 border border-amber-800/60 rounded-xl text-xs text-amber-300">
      <span class="font-medium animate-pulse text-[11px]">Processing task...</span>
      <button
        type="button"
        class="bg-amber-600 hover:bg-amber-500 text-white font-bold text-[10px] px-2 py-0.5 rounded-md transition-colors"
        @click="store.cancelTask"
      >
        ⏹️ Stop
      </button>
    </div>

    <!-- Synced Conversation Message Stream -->
    <div
      ref="chatScrollContainer"
      class="max-h-64 min-h-[120px] overflow-y-auto space-y-2.5 py-1.5 px-0.5 text-xs font-sans scrollbar-thin"
    >
      <ChatMessage
        v-for="msg in store.messages"
        :key="msg.id"
        :message="msg"
      />
    </div>

    <!-- Mini Prompt & Speech Input Bar -->
    <form class="flex items-center gap-1.5 pt-2 border-t border-dark-border" @submit.prevent="handleMiniSubmit">
      <!-- Microphone Button -->
      <VoiceButton />

      <!-- Input Text Field -->
      <input
        v-model="miniInput"
        type="text"
        placeholder="Speak or type command..."
        class="flex-1 bg-dark-bg border border-dark-border rounded-xl px-3 py-1.5 text-xs text-dark-text focus:outline-none focus:border-brand-500 transition-colors"
        :disabled="store.currentState === 'thinking' || store.currentState === 'executing'"
        @keydown.enter.prevent="handleMiniSubmit"
      />

      <!-- Send Button -->
      <button
        type="submit"
        class="bg-brand-600 hover:bg-brand-500 text-white font-medium text-xs px-3 py-1.5 rounded-xl transition-colors disabled:opacity-50 flex items-center gap-1 shadow-md"
        :disabled="!miniInput.trim() || store.currentState === 'thinking' || store.currentState === 'executing'"
      >
        <span>Send</span>
      </button>
    </form>
  </div>
</template>
