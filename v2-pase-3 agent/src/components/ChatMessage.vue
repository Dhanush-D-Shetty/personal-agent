<script setup lang="ts">
import { ref } from 'vue';
import { ChatMessage } from '../types';

const props = defineProps<{
  message: ChatMessage;
}>();

const copied = ref(false);

function copyText() {
  navigator.clipboard.writeText(props.message.content);
  copied.value = true;
  setTimeout(() => {
    copied.value = false;
  }, 2000);
}
</script>

<template>
  <div
    class="flex flex-col max-w-[85%] rounded-2xl p-4 text-sm shadow-sm transition-all duration-200"
    :class="[
      message.role === 'user'
        ? 'ml-auto bg-brand-600 text-white rounded-br-xs'
        : message.role === 'assistant'
        ? 'mr-auto bg-dark-card border border-dark-border text-dark-text rounded-bl-xs'
        : 'mx-auto bg-slate-800/80 text-dark-muted text-xs border border-slate-700/60'
    ]"
  >
    <!-- Header info: Role & Time -->
    <div class="flex items-center justify-between text-[11px] opacity-70 mb-2 gap-4">
      <span class="font-bold capitalize flex items-center gap-1.5">
        <span
          class="w-1.5 h-1.5 rounded-full"
          :class="message.role === 'user' ? 'bg-white' : 'bg-brand-500'"
        ></span>
        {{ message.role }}
      </span>
      <div class="flex items-center gap-2">
        <span>{{ message.timestamp }}</span>

        <!-- Copy button for Assistant text -->
        <button
          v-if="message.role === 'assistant'"
          class="hover:opacity-100 opacity-60 text-xs px-1.5 py-0.5 rounded bg-dark-bg/60 border border-dark-border hover:bg-slate-700 transition-all"
          title="Copy Assistant Output"
          @click="copyText"
        >
          <span v-if="copied" class="text-emerald-400 font-medium">Copied!</span>
          <span v-else>Copy</span>
        </button>
      </div>
    </div>

    <!-- Message Content -->
    <div class="whitespace-pre-wrap leading-relaxed font-sans">
      {{ message.content }}
    </div>

    <!-- Optional Tool execution badge if present -->
    <div
      v-if="message.toolName"
      class="mt-2.5 pt-2 border-t border-dark-border/40 text-xs font-mono text-dark-muted flex items-center gap-2"
    >
      <span class="px-1.5 py-0.5 rounded bg-slate-800 text-brand-400 text-[10px]">TOOL</span>
      <span>{{ message.toolName }}</span>
    </div>
  </div>
</template>
