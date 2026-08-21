<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { useAgentStore } from '../store/agentStore';
import ChatMessage from './ChatMessage.vue';
import TextGeneratorBox from './TextGeneratorBox.vue';

const store = useAgentStore();
const chatContainer = ref<HTMLDivElement | null>(null);
const showConfirmClear = ref(false);

function scrollToBottom() {
  nextTick(() => {
    if (chatContainer.value) {
      chatContainer.value.scrollTop = chatContainer.value.scrollHeight;
    }
  });
}

watch(() => store.messages.length, () => {
  scrollToBottom();
});

function handleClear() {
  store.clearConversation();
  showConfirmClear.value = false;
}
</script>

<template>
  <div class="flex-1 flex flex-col min-h-0 bg-dark-bg/40 border border-dark-border rounded-xl overflow-hidden shadow-inner">
    <!-- Chat Header Bar: Controls & Clear Conversation -->
    <div class="px-4 py-2 border-b border-dark-border/80 bg-dark-card/60 flex items-center justify-between">
      <div class="flex items-center gap-2 text-xs font-semibold text-dark-text">
        <span class="w-2 h-2 rounded-full bg-brand-500"></span>
        <span>Conversation Context ({{ store.messages.length }} messages)</span>
      </div>

      <div class="flex items-center gap-2">
        <!-- Clear Chat Button -->
        <div class="relative">
          <button
            v-if="!showConfirmClear"
            type="button"
            class="text-[11px] text-dark-muted hover:text-red-400 border border-dark-border hover:border-red-500/40 bg-dark-bg px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 font-medium"
            title="Clear persistent conversation history and reset context"
            @click="showConfirmClear = true"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span>Clear Chat</span>
          </button>

          <!-- Confirm Clear Prompt -->
          <div v-else class="flex items-center gap-1.5 bg-red-950/80 border border-red-800 px-2 py-0.5 rounded-lg text-xs animate-fade-in">
            <span class="text-[11px] text-red-200 font-medium">Reset conversation?</span>
            <button
              type="button"
              class="px-2 py-0.5 bg-red-600 hover:bg-red-500 text-white rounded text-[10px] font-bold"
              @click="handleClear"
            >
              Yes, Clear
            </button>
            <button
              type="button"
              class="px-1.5 py-0.5 text-dark-muted hover:text-white text-[10px]"
              @click="showConfirmClear = false"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Messages Scroll Area -->
    <div ref="chatContainer" class="flex-1 p-4 overflow-y-auto space-y-4 font-sans">
      <!-- Dedicated Text Generation & Copy Box -->
      <TextGeneratorBox
        v-if="store.transcribedText"
        :raw-transcription="store.transcribedText"
      />

      <ChatMessage
        v-for="msg in store.messages"
        :key="msg.id"
        :message="msg"
      />

      <!-- Animated Typing / Thinking Indicator -->
      <div v-if="store.currentState === 'thinking'" class="flex items-center gap-2 text-dark-muted text-xs p-3 bg-dark-card/50 border border-dark-border rounded-xl max-w-xs animate-pulse">
        <div class="flex gap-1">
          <span class="w-2 h-2 rounded-full bg-brand-500 animate-bounce"></span>
          <span class="w-2 h-2 rounded-full bg-brand-500 animate-bounce delay-100"></span>
          <span class="w-2 h-2 rounded-full bg-brand-500 animate-bounce delay-200"></span>
        </div>
        <span>Assistant is reasoning...</span>
      </div>
    </div>
  </div>
</template>
