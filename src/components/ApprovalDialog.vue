<script setup lang="ts">
import { useAgentStore } from '../store/agentStore';

const store = useAgentStore();
</script>

<template>
  <Teleport to="body">
    <div
      v-if="store.currentState === 'waiting_approval' && store.pendingApproval"
      class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
    >
      <div class="bg-dark-card border border-purple-500/50 rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4">
        <!-- Header -->
        <div class="flex items-center justify-between border-b border-dark-border pb-3">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/40 uppercase">
              {{ store.pendingApproval.riskLevel }} RISK ACTION
            </span>
          </div>
          <span class="text-xs text-dark-muted font-mono">Confirmation Required</span>
        </div>

        <!-- Body description -->
        <div>
          <h3 class="text-base font-bold text-dark-text mb-1">
            Tool Request: <span class="text-brand-400 font-mono">{{ store.pendingApproval.toolName }}</span>
          </h3>
          <p class="text-xs text-dark-muted leading-relaxed">
            {{ store.pendingApproval.description }}
          </p>
        </div>

        <!-- Arguments Inspector Box -->
        <div class="bg-dark-bg/80 border border-dark-border rounded-xl p-3 text-xs font-mono">
          <div class="text-[10px] text-dark-muted uppercase font-bold mb-1">Parameters:</div>
          <pre class="text-slate-300 overflow-x-auto text-[11px]">{{ JSON.stringify(store.pendingApproval.arguments, null, 2) }}</pre>
        </div>

        <!-- Action Buttons -->
        <div class="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            class="px-4 py-2 rounded-xl text-xs font-semibold bg-dark-bg border border-dark-border text-dark-text hover:bg-slate-800 transition-colors"
            @click="store.resolveApproval(false)"
          >
            Deny Action
          </button>
          <button
            type="button"
            class="px-4 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/30 transition-all flex items-center gap-1.5"
            @click="store.resolveApproval(true)"
          >
            Approve Execution
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
