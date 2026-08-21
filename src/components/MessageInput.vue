<script setup lang="ts">
import { ref, watch } from 'vue';
import { useAgentStore } from '../store/agentStore';
import { TextGenerateTool } from '../../src-agent/src/tools/textGenerate.tool';
import VoiceButton from './VoiceButton.vue';

const store = useAgentStore();
const generateTool = new TextGenerateTool();

const inputText = ref('');
const isCopiedAsIs = ref(false);
const isCopiedCleaned = ref(false);

// Sync transcribed speech text directly into the input box
watch(
  () => store.transcribedText,
  (newText) => {
    if (newText) {
      inputText.value = newText;
    }
  }
);

function handleSubmit() {
  if (!inputText.value.trim()) return;
  store.handleUserCommand(inputText.value);
  inputText.value = '';
}

async function copyAsIs() {
  if (!inputText.value.trim()) return;

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(inputText.value);
    }
    isCopiedAsIs.value = true;
    store.addActivity({
      toolName: 'text.copy',
      actionDescription: `Copied raw input text directly (${inputText.value.length} chars)`,
      riskLevel: 'LOW',
      status: 'SUCCESS',
    });

    setTimeout(() => {
      isCopiedAsIs.value = false;
    }, 2000);
  } catch (err: any) {
    store.addActivity({
      toolName: 'text.copy',
      actionDescription: `Copy failed: ${err.message}`,
      riskLevel: 'LOW',
      status: 'FAILED',
    });
  }
}

async function cleanAndCopy() {
  if (!inputText.value.trim()) return;

  const cleaned = generateTool.cleanTranscript(inputText.value, 'professional');
  inputText.value = cleaned;

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(cleaned);
    }
    isCopiedCleaned.value = true;
    store.addActivity({
      toolName: 'text.generate',
      actionDescription: `Cleaned and copied formatted text (${cleaned.length} chars)`,
      riskLevel: 'LOW',
      status: 'SUCCESS',
    });

    setTimeout(() => {
      isCopiedCleaned.value = false;
    }, 2000);
  } catch (err: any) {
    store.addActivity({
      toolName: 'text.copy',
      actionDescription: `Copy failed: ${err.message}`,
      riskLevel: 'LOW',
      status: 'FAILED',
    });
  }
}
</script>

<template>
  <div class="border-t border-dark-border bg-dark-card p-4">
    <!-- Live Voice Transcription Banner -->
    <div
      v-if="store.speechState === 'listening'"
      class="mb-3 px-3 py-2 bg-red-950/40 border border-red-800/60 rounded-xl flex items-center justify-between text-xs text-red-300 animate-fade-in"
    >
      <div class="flex items-center gap-2">
        <span class="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
        <span class="font-medium">Listening... Speak your command now</span>
      </div>
      <button
        type="button"
        class="text-red-400 hover:text-red-200 underline font-mono text-[11px]"
        @click="store.cancelListening"
      >
        Cancel
      </button>
    </div>

    <!-- Error Toast Banner -->
    <div
      v-if="store.speechErrorMessage"
      class="mb-3 px-3 py-2 bg-amber-950/40 border border-amber-800/60 rounded-xl flex items-center justify-between text-xs text-amber-300"
    >
      <span>⚠️ {{ store.speechErrorMessage }}</span>
      <button
        type="button"
        class="text-amber-400 hover:text-amber-200 text-xs ml-2"
        @click="store.speechErrorMessage = ''"
      >
        ✕
      </button>
    </div>

    <form class="flex flex-col gap-2" @submit.prevent="handleSubmit">
      <div class="flex items-center gap-2">
        <!-- Voice Microphone Toggle -->
        <VoiceButton />

        <!-- Copyable / Editable Text Input Box -->
        <div class="relative flex-1">
          <input
            v-model="inputText"
            type="text"
            placeholder="Ask a question, type a prompt, or speak a command..."
            class="w-full bg-dark-bg border border-dark-border rounded-xl px-4 py-2.5 text-sm text-dark-text placeholder-dark-muted focus:outline-none focus:border-brand-500 transition-colors"
            @keydown.enter.prevent="handleSubmit"
          />

          <!-- Clear input button -->
          <button
            v-if="inputText"
            type="button"
            class="absolute right-3 top-1/2 -translate-y-1/2 text-dark-muted hover:text-dark-text text-xs"
            @click="inputText = ''"
          >
            ✕
          </button>
        </div>
      </div>

      <!-- Explicit Action Buttons Bar -->
      <div class="flex items-center justify-end gap-2 pt-1">
        <!-- Stop Active Task Button -->
        <button
          v-if="store.currentState === 'thinking' || store.currentState === 'executing'"
          type="button"
          class="bg-amber-600 hover:bg-amber-500 text-white font-medium text-xs px-4 py-1.5 rounded-lg transition-colors flex items-center gap-1 shadow-md animate-pulse"
          title="Cancel active task execution immediately"
          @click="store.cancelTask"
        >
          <span>⏹️ Stop Task</span>
        </button>

        <!-- Copy As Is Button -->
        <button
          type="button"
          class="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-dark-border bg-dark-bg hover:bg-dark-muted/20 text-dark-text transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="!inputText.trim()"
          @click="copyAsIs"
        >
          <svg
            v-if="isCopiedAsIs"
            xmlns="http://www.w3.org/2000/svg"
            class="w-3.5 h-3.5 text-green-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
          <svg
            v-else
            xmlns="http://www.w3.org/2000/svg"
            class="w-3.5 h-3.5 text-dark-muted"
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
          <span>{{ isCopiedAsIs ? 'Copied As Is!' : 'Copy As Is' }}</span>
        </button>

        <!-- Clean & Copy Button -->
        <button
          type="button"
          class="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-brand-500/40 bg-brand-950/30 hover:bg-brand-900/50 text-brand-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="!inputText.trim()"
          @click="cleanAndCopy"
        >
          <svg
            v-if="isCopiedCleaned"
            xmlns="http://www.w3.org/2000/svg"
            class="w-3.5 h-3.5 text-green-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
          <svg
            v-else
            xmlns="http://www.w3.org/2000/svg"
            class="w-3.5 h-3.5 text-brand-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>
          <span>{{ isCopiedCleaned ? 'Cleaned & Copied!' : 'Clean & Copy' }}</span>
        </button>

        <!-- Send Button -->
        <button
          type="submit"
          class="bg-brand-600 hover:bg-brand-500 text-white font-medium text-xs px-4 py-1.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 shadow-md ml-1"
          :disabled="!inputText.trim() || store.currentState === 'thinking' || store.currentState === 'executing'"
        >
          <span>Send</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-3.5 h-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
            />
          </svg>
        </button>
      </div>
    </form>
  </div>
</template>
