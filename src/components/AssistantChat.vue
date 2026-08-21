<script setup lang="ts">
import { ref } from 'vue';
import { useAgentStore } from '../store/agentStore';
import { useAgent } from '../composables/useAgent';

const store = useAgentStore();
const { sendMessage } = useAgent();

const inputText = ref('');

function handleSubmit() {
  if (!inputText.value.trim()) return;
  const text = inputText.value;
  inputText.value = '';
  sendMessage(text);
}
</script>

<template>
  <div class="flex flex-col h-full bg-dark-card border border-dark-border rounded-xl shadow-md overflow-hidden">
    <!-- Header -->
    <div class="p-4 border-b border-dark-border flex items-center justify-between bg-dark-card/50">
      <h2 class="text-sm font-semibold text-dark-text flex items-center gap-2">
        <span class="w-2 h-2 rounded-full bg-brand-500"></span>
        Assistant Conversation
      </h2>
    </div>

    <!-- Messages Container -->
    <div class="flex-1 p-4 overflow-y-auto space-y-4">
      <div
        v-for="msg in store.messages"
        :key="msg.id"
        :class="[
          'flex flex-col max-w-[85%] rounded-xl p-3 text-sm shadow-sm',
          msg.role === 'user'
            ? 'ml-auto bg-brand-600 text-white rounded-br-none'
            : msg.role === 'assistant'
            ? 'mr-auto bg-dark-bg border border-dark-border text-dark-text rounded-bl-none'
            : 'mx-auto bg-slate-800 text-dark-muted text-xs border border-slate-700'
        ]"
      >
        <div class="flex items-center justify-between text-[10px] opacity-70 mb-1">
          <span class="font-bold capitalize">{{ msg.role }}</span>
          <span>{{ msg.timestamp }}</span>
        </div>
        <p class="whitespace-pre-wrap leading-relaxed">{{ msg.content }}</p>
      </div>
    </div>

    <!-- Input Box -->
    <form class="p-3 border-t border-dark-border bg-dark-bg/40 flex gap-2" @submit.prevent="handleSubmit">
      <input
        v-model="inputText"
        type="text"
        placeholder="Type a command or ask a question..."
        class="flex-1 bg-dark-bg border border-dark-border rounded-lg px-4 py-2 text-sm text-dark-text placeholder-dark-muted focus:outline-none focus:border-brand-500 transition-colors"
      />
      <button
        type="submit"
        :disabled="!inputText.trim() || store.status === 'thinking'"
        class="bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium px-4 py-2 rounded-lg disabled:opacity-40 transition-colors flex items-center gap-1"
      >
        Send
      </button>
    </form>
  </div>
</template>
