<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useAgentStore } from '../store/agentStore';
import { TextGenerateTool } from '../../src-agent/src/tools/textGenerate.tool';

const props = defineProps<{
  rawTranscription?: string;
  initialGeneratedText?: string;
}>();

const emit = defineEmits<{
  (e: 'copied', text: string): void;
}>();

const store = useAgentStore();
const generateTool = new TextGenerateTool();

const rawText = ref(props.rawTranscription || '');
const selectedStyle = ref<'professional' | 'email' | 'casual' | 'concise'>('professional');
const generatedText = ref('');
const isCopied = ref(false);
const showOriginal = ref(false);
const isRegenerating = ref(false);

// Watch for live incoming speech transcription updates
watch(
  () => props.rawTranscription,
  (newRaw) => {
    if (newRaw && newRaw.trim()) {
      rawText.value = newRaw;
      generatedText.value = generateTool.cleanTranscript(newRaw, selectedStyle.value);
    }
  },
  { immediate: true }
);

watch(
  () => props.initialGeneratedText,
  (newInit) => {
    if (newInit && newInit.trim()) {
      generatedText.value = newInit;
    }
  }
);

const wordCount = computed(() => {
  return generatedText.value.trim() ? generatedText.value.trim().split(/\s+/).length : 0;
});

const characterCount = computed(() => generatedText.value.length);

async function copyToClipboard() {
  if (!generatedText.value) return;

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(generatedText.value);
    }
    isCopied.value = true;
    emit('copied', generatedText.value);

    store.addActivity({
      toolName: 'text.copy',
      actionDescription: `Copied ${characterCount.value} characters to clipboard`,
      riskLevel: 'LOW',
      status: 'SUCCESS',
    });

    setTimeout(() => {
      isCopied.value = false;
    }, 2500);
  } catch (err: any) {
    store.addActivity({
      toolName: 'text.copy',
      actionDescription: `Clipboard copy failed: ${err.message}`,
      riskLevel: 'LOW',
      status: 'FAILED',
    });
  }
}

function handleRegenerate() {
  isRegenerating.value = true;
  store.setAgentState('thinking', `Refining text into ${selectedStyle.value} style...`);

  setTimeout(() => {
    generatedText.value = generateTool.cleanTranscript(rawText.value, selectedStyle.value);
    isRegenerating.value = false;
    store.setAgentState('idle');

    store.addActivity({
      toolName: 'text.generate',
      actionDescription: `Cleaned and generated text in [${selectedStyle.value}] format`,
      riskLevel: 'LOW',
      status: 'SUCCESS',
    });
  }, 300);
}
</script>

<template>
  <div v-if="generatedText" class="bg-dark-card border border-brand-500/40 rounded-2xl p-4 shadow-xl mb-4 transition-all animate-fade-in">
    <!-- Header & Action Status -->
    <div class="flex items-center justify-between pb-3 mb-3 border-b border-dark-border">
      <div class="flex items-center gap-2">
        <span class="w-2.5 h-2.5 rounded-full bg-brand-500 animate-pulse"></span>
        <h3 class="font-semibold text-xs text-dark-text uppercase tracking-wider">
          Generated Text Box
        </h3>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-[10px] text-dark-muted font-mono">
          {{ wordCount }} words | {{ characterCount }} chars
        </span>
      </div>
    </div>

    <!-- Style Toolbar -->
    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
      <div class="flex items-center gap-1 bg-dark-bg p-1 rounded-xl border border-dark-border">
        <button
          type="button"
          class="px-2.5 py-1 text-xs rounded-lg font-medium transition-colors"
          :class="selectedStyle === 'professional' ? 'bg-brand-600 text-white' : 'text-dark-muted hover:text-dark-text'"
          @click="selectedStyle = 'professional'; handleRegenerate()"
        >
          Professional
        </button>
        <button
          type="button"
          class="px-2.5 py-1 text-xs rounded-lg font-medium transition-colors"
          :class="selectedStyle === 'email' ? 'bg-brand-600 text-white' : 'text-dark-muted hover:text-dark-text'"
          @click="selectedStyle = 'email'; handleRegenerate()"
        >
          Email
        </button>
        <button
          type="button"
          class="px-2.5 py-1 text-xs rounded-lg font-medium transition-colors"
          :class="selectedStyle === 'concise' ? 'bg-brand-600 text-white' : 'text-dark-muted hover:text-dark-text'"
          @click="selectedStyle = 'concise'; handleRegenerate()"
        >
          Concise
        </button>
      </div>

      <button
        type="button"
        class="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 px-2 py-1 rounded-lg border border-brand-500/30 hover:border-brand-500/60 transition-colors"
        :disabled="isRegenerating"
        @click="handleRegenerate"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-3.5 h-3.5"
          :class="{ 'animate-spin': isRegenerating }"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
          />
        </svg>
        <span>Regenerate</span>
      </button>
    </div>

    <!-- Editable Generated Text Container -->
    <div class="relative mb-3">
      <textarea
        v-model="generatedText"
        rows="3"
        class="w-full bg-dark-bg border border-dark-border rounded-xl p-3 text-sm text-dark-text font-sans focus:outline-none focus:border-brand-500 transition-colors resize-y"
        placeholder="Generated text will appear here..."
      ></textarea>
    </div>

    <!-- Action Bar: Copy Button & Toggle Original -->
    <div class="flex items-center justify-between pt-2 border-t border-dark-border/60">
      <button
        type="button"
        class="text-xs text-dark-muted hover:text-dark-text flex items-center gap-1 font-mono"
        @click="showOriginal = !showOriginal"
      >
        <span>{{ showOriginal ? 'Hide' : 'Show' }} Raw Transcription</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-3.5 h-3.5 transform transition-transform"
          :class="{ 'rotate-180': showOriginal }"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <button
        type="button"
        class="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-md"
        :class="
          isCopied
            ? 'bg-green-600 text-white'
            : 'bg-brand-600 hover:bg-brand-500 text-white'
        "
        @click="copyToClipboard"
      >
        <svg
          v-if="isCopied"
          xmlns="http://www.w3.org/2000/svg"
          class="w-4 h-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
        </svg>
        <svg
          v-else
          xmlns="http://www.w3.org/2000/svg"
          class="w-4 h-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
          />
        </svg>
        <span>{{ isCopied ? 'Copied!' : 'Copy to Clipboard' }}</span>
      </button>
    </div>

    <!-- Collapsible Raw Transcription Box -->
    <div
      v-if="showOriginal"
      class="mt-3 p-3 bg-dark-bg/80 border border-dark-border rounded-xl text-xs font-mono text-dark-muted animate-fade-in"
    >
      <span class="block text-[10px] text-dark-muted font-sans font-semibold mb-1 uppercase">
        Original Voice Speech Transcript:
      </span>
      <p class="italic text-dark-text/80 font-mono">"{{ rawText }}"</p>
    </div>
  </div>
</template>
