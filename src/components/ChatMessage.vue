<script setup lang="ts">
import { ref, computed } from 'vue';
import { ChatMessage, ResearchResult } from '../types';
import { useAgentStore } from '../store/agentStore';
import ResearchCard from './ResearchCard.vue';

const props = defineProps<{
  message: ChatMessage;
}>();

const store = useAgentStore();
const copied = ref(false);

const parsedResearchResult = computed<ResearchResult | null>(() => {
  if (!props.message.content) return null;

  // Try to parse structured ResearchResult JSON from message content or tool metadata
  try {
    const jsonMatch = props.message.content.match(/\{[\s\S]*"topic":[\s\S]*"references":[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]) as ResearchResult;
    }
  } catch {
    // ignore
  }

  return null;
});

const formattedHtml = computed(() => {
  if (!props.message.content) return '';

  let raw = props.message.content;

  // 1. Escape HTML special characters
  let escaped = raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // 2. Convert markdown links [Text](https://url) to clickable <a> tags
  escaped = escaped.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s<>"')]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-indigo-400 hover:text-indigo-300 font-semibold underline cursor-pointer inline-flex items-center gap-1">$1 <svg class="inline h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg></a>'
  );

  // 3. Convert standalone https:// or http:// URLs (not inside href) to clickable <a> tags
  escaped = escaped.replace(
    /(?<!href=")(https?:\/\/[^\s<>"')]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-indigo-400 hover:text-indigo-300 underline font-mono cursor-pointer">$1</a>'
  );

  return escaped;
});

const senderName = computed(() => {
  if (props.message.role === 'user') return 'User';
  if (props.message.role === 'system') return 'System';

  const modelId = props.message.model || store.settings.llmModel;
  const modelLabelMap: Record<string, string> = {
    'gemini-1.5-flash': 'Gemini 1.5 Flash',
    'gemini-1.5-pro': 'Gemini 1.5 Pro',
    'gemini-3.6-flash': 'Gemini 3.6 Flash',
    'meta/llama-3.1-8b-instruct': 'Llama 3.1 8B',
    'meta/llama-3.3-70b-instruct': 'Llama 3.3 70B',
    'meta/llama-3.1-70b-instruct': 'Llama 3.1 70B',
    'nvidia/neva-22b': 'NVIDIA Neva 22B',
    'mistralai/mixtral-8x22b-instruct-v0.1': 'Mixtral 8x22B',
  };

  const label = modelLabelMap[modelId] || modelId || 'Gemini';
  return `Assistant (${label})`;
});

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
    <!-- Header info: Role, Time, Status & Actions -->
    <div class="flex items-center justify-between text-[11px] opacity-70 mb-2 gap-4">
      <span class="font-bold flex items-center gap-1.5">
        <span
          class="w-1.5 h-1.5 rounded-full"
          :class="message.role === 'user' ? 'bg-white' : 'bg-brand-500'"
        ></span>
        {{ senderName }}
      </span>

      <div class="flex items-center gap-2">
        <!-- Message Status Badges -->
        <span
          v-if="message.status === 'streaming'"
          class="inline-flex items-center gap-1 text-[10px] text-blue-400 font-mono animate-pulse"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
          streaming...
        </span>

        <span
          v-else-if="message.status === 'interrupted'"
          class="inline-flex items-center gap-1 text-[10px] text-amber-400 font-mono"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
          interrupted
        </span>

        <span
          v-else-if="message.status === 'error'"
          class="inline-flex items-center gap-1 text-[10px] text-red-400 font-mono"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-red-400"></span>
          error
        </span>

        <span
          v-else-if="message.status === 'completed'"
          class="text-emerald-400 text-[10px]"
          title="Response Complete"
        >
          ✓
        </span>

        <!-- Timestamp -->
        <span>{{ message.timestamp }}</span>

        <!-- Stop Speaking Button directly inside Assistant Message Bubble -->
        <button
          v-if="message.role === 'assistant' && store.speechState === 'speaking'"
          type="button"
          class="flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md animate-pulse ml-1"
          title="Stop assistant from speaking"
          @click="store.stopSpeaking"
        >
          <span>🔇 Stop</span>
        </button>

        <!-- Copy button for Assistant text -->
        <button
          v-if="message.role === 'assistant'"
          type="button"
          class="hover:opacity-100 opacity-60 text-xs px-1.5 py-0.5 rounded bg-dark-bg/60 border border-dark-border hover:bg-slate-700 transition-all ml-1"
          title="Copy Assistant Output"
          @click="copyText"
        >
          <span v-if="copied" class="text-emerald-400 font-medium">Copied!</span>
          <span v-else>Copy</span>
        </button>
      </div>
    </div>

    <!-- Message Content -->
    <div class="whitespace-pre-wrap leading-relaxed font-sans" v-html="formattedHtml"></div>

    <!-- Structured Research Result Card -->
    <ResearchCard v-if="parsedResearchResult" :result="parsedResearchResult" />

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
