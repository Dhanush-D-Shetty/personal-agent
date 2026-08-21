<script setup lang="ts">
import { useAgentStore } from '../store/agentStore';

const store = useAgentStore();
</script>

<template>
  <Teleport to="body">
    <div v-if="store.isSettingsOpen" class="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end">
      <div
        class="bg-dark-card border-l border-dark-border w-full max-w-md h-full p-6 flex flex-col justify-between shadow-2xl animate-slide-in">
        <div>
          <!-- Header -->
          <div class="flex items-center justify-between border-b border-dark-border pb-4 mb-6">
            <h2 class="text-base font-bold text-dark-text flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-brand-500" fill="none" viewBox="0 0 24 24"
                stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Assistant Settings
            </h2>
            <button
              class="text-dark-muted hover:text-dark-text text-xs p-1 rounded bg-dark-bg border border-dark-border"
              @click="store.isSettingsOpen = false">
              ✕ Close
            </button>
          </div>

          <!-- Form Settings Controls -->
          <div class="space-y-5 text-xs">
            <!-- Workspace Boundary -->
            <div>
              <label class="block font-semibold text-dark-text mb-1">Restricted Workspace Root Path</label>
              <input v-model="store.settings.workspacePath" type="text"
                class="w-full bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-xs font-mono text-dark-text" />
              <p class="text-[10px] text-dark-muted mt-1">Git and file tools are sandboxed inside this root directory.
              </p>
            </div>

            <!-- LLM Engine Selection -->
            <div>
              <label class="block font-semibold text-dark-text mb-1">LLM Model Provider</label>
              <select v-model="store.settings.llmModel"
                class="w-full bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-xs text-dark-text">
                <optgroup label="Google AI Studio (Gemini)">
                  <option value="gemini-3.6-flash">Gemini 3.6 Flash</option>
                  <option value="gemini-3.5-flash">Gemini 3.5 Flash</option>
                  <option value="gemini-3.5-pro">Gemini 3.5 Pro</option>
                  <option value="gemini-3.5-flash">Gemini 2.0 Flash (Recommended)</option>
                  <option value="gemini-3.5-flash-lite">Gemini 2.0 Flash-Lite</option>
                  <option value="gemini-2.0-pro-exp">Gemini 2.0 Pro Experimental</option>
                  <option value="gemini-3.5-flash-thinking-exp">Gemini 2.0 Flash Thinking</option>
                  <option value="gemini-3.6-flash">Gemini 3.6 Flash</option>
                  <option value="gemini-3.6-flash-8b">Gemini 3.6 Flash-8B</option>
                  <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
                </optgroup>
                <optgroup label="OpenAI">
                  <option value="gpt-4o">GPT-4o</option>
                  <option value="gpt-4o-mini">GPT-4o Mini</option>
                  <option value="o1">o1 Reasoning</option>
                  <option value="o3-mini">o3-Mini</option>
                </optgroup>
                <optgroup label="Anthropic">
                  <option value="claude-3-5-sonnet">Claude 3.5 Sonnet</option>
                  <option value="claude-3-5-haiku">Claude 3.5 Haiku</option>
                  <option value="claude-3-opus">Claude 3 Opus</option>
                </optgroup>
                <optgroup label="Local (Ollama)">
                  <option value="llama3.1:8b">Llama 3.1 8B Instruct</option>
                  <option value="qwen2.5-coder:7b">Qwen 2.5 Coder 7B</option>
                  <option value="deepseek-r1:7b">DeepSeek R1 Distill 7B</option>
                </optgroup>
              </select>
            </div>

            <!-- Toggles -->
            <div class="flex items-center justify-between p-3 bg-dark-bg/60 border border-dark-border rounded-xl">
              <div>
                <span class="font-semibold text-dark-text block">Auto-Start on Boot</span>
                <span class="text-[10px] text-dark-muted">Launch tray application when Windows starts</span>
              </div>
              <input v-model="store.settings.autoStartOnBoot" type="checkbox"
                class="w-4 h-4 accent-brand-500 rounded" />
            </div>

            <div class="flex items-center justify-between p-3 bg-dark-bg/60 border border-dark-border rounded-xl">
              <div>
                <span class="font-semibold text-dark-text block">Voice Replies (TTS)</span>
                <span class="text-[10px] text-dark-muted">Speak assistant answers using local Web Speech API</span>
              </div>
              <input v-model="store.settings.ttsVoiceEnabled" type="checkbox"
                class="w-4 h-4 accent-brand-500 rounded" />
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="pt-4 border-t border-dark-border flex justify-end">
          <button type="button"
            class="bg-brand-600 hover:bg-brand-500 text-white font-medium text-xs px-5 py-2 rounded-xl transition-colors"
            @click="store.isSettingsOpen = false">
            Save Changes
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
