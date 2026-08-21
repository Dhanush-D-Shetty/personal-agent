<script setup lang="ts">
import { useAgentStore } from '../store/agentStore';
import StatusIndicator from './StatusIndicator.vue';
import ChatWindow from './ChatWindow.vue';
import MessageInput from './MessageInput.vue';
import ActivityPanel from './ActivityPanel.vue';
import ApprovalDialog from './ApprovalDialog.vue';
import SettingsPanel from './SettingsPanel.vue';
import DesktopCompanion from './DesktopCompanion.vue';

const store = useAgentStore();
</script>

<template>
  <div class="h-screen flex flex-col bg-dark-bg text-dark-text p-4 font-sans overflow-hidden">
    <!-- Header -->
    <header class="flex items-center justify-between py-3 px-4 bg-dark-card border border-dark-border rounded-xl mb-4 shadow-sm shrink-0">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-indigo-700 flex items-center justify-center font-bold text-white shadow-md shadow-brand-500/20">
          AI
        </div>
        <div>
          <h1 class="text-sm font-bold text-dark-text leading-tight">Personal Desktop Assistant</h1>
          <p class="text-[11px] text-dark-muted">Sandboxed Local Agent</p>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <StatusIndicator />

        <!-- Settings Button -->
        <button
          type="button"
          class="p-2 rounded-lg bg-dark-bg border border-dark-border hover:bg-slate-800 text-dark-muted hover:text-dark-text transition-colors"
          title="Open Assistant Settings"
          @click="store.isSettingsOpen = true"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>
    </header>

    <!-- Main Workspace Grid -->
    <main class="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-0">
      <!-- Left (2 cols): Conversation Area -->
      <section class="lg:col-span-2 flex flex-col gap-3 min-h-0">
        <ChatWindow />
        <MessageInput />
      </section>

      <!-- Right (1 col): Activity & Tool Execution Stream -->
      <section class="flex flex-col min-h-0">
        <ActivityPanel />
      </section>
    </main>

    <!-- Floating Desktop Companion -->
    <DesktopCompanion />

    <!-- Modals -->
    <ApprovalDialog />
    <SettingsPanel />
  </div>
</template>
