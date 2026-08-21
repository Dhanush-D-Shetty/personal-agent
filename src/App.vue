<script setup lang="ts">
import StatusBadge from './components/StatusBadge.vue';
import TranscriptionBox from './components/TranscriptionBox.vue';
import AssistantChat from './components/AssistantChat.vue';
import LogsViewer from './components/LogsViewer.vue';
</script>

<template>
  <div class="min-h-screen flex flex-col bg-dark-bg text-dark-text p-4 font-sans">
    <!-- Navbar Header -->
    <header class="flex items-center justify-between py-3 px-4 bg-dark-card border border-dark-border rounded-xl mb-4 shadow-sm">
      <div class="flex items-center gap-3">
        <div class="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center font-bold text-white shadow-md">
          AI
        </div>
        <div>
          <h1 class="text-sm font-bold text-dark-text leading-none">Personal Desktop Assistant</h1>
          <p class="text-[11px] text-dark-muted mt-0.5">Sandboxed Local Assistant Architecture</p>
        </div>
      </div>

      <StatusBadge />
    </header>

    <!-- Main Content Grid -->
    <main class="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-0">
      <!-- Left / Center: Chat Area (2 cols) -->
      <section class="lg:col-span-2 flex flex-col gap-4">
        <AssistantChat class="flex-1 min-h-[400px]" />
      </section>

      <!-- Right Column: Speech & Logs (1 col) -->
      <section class="flex flex-col gap-4">
        <TranscriptionBox />
        <LogsViewer class="flex-1 min-h-[250px]" />
      </section>
    </main>
  </div>
</template>
