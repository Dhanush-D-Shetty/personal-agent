<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { useAgentStore } from '../store/agentStore';
import ChatMessage from './ChatMessage.vue';

const store = useAgentStore();
const chatContainer = ref<HTMLDivElement | null>(null);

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
</script>

<template>
  <div class="flex-1 flex flex-col min-h-0 bg-dark-bg/40 border border-dark-border rounded-xl overflow-hidden shadow-inner">
    <!-- Messages Scroll Area -->
    <div ref="chatContainer" class="flex-1 p-4 overflow-y-auto space-y-4 font-sans">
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
