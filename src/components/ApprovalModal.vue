<template>
  <Teleport to="body">
    <div
      v-if="store.activePendingApproval"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md animate-fade-in"
    >
      <div
        class="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl transition-all"
        :class="borderClass"
      >
        <!-- Modal Header -->
        <div class="flex items-center justify-between border-b border-slate-800 p-5 bg-slate-950/50">
          <div class="flex items-center gap-3">
            <div
              class="flex h-10 w-10 items-center justify-center rounded-xl font-bold"
              :class="iconBgClass"
            >
              <svg v-if="approval.riskLevel === 'CRITICAL' || approval.riskLevel === 'HIGH'" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <svg v-else class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 class="text-base font-bold text-slate-100">Human Approval Required</h3>
              <p class="text-xs text-slate-400">Request #{{ approval.approvalId }} • {{ approval.timestamp }}</p>
            </div>
          </div>

          <!-- 5. Risk Level Badge -->
          <span
            class="rounded-full px-3 py-1 text-xs font-bold border"
            :class="badgeClass"
          >
            {{ approval.riskLevel }} RISK
          </span>
        </div>

        <!-- Modal Body -->
        <div class="space-y-4 p-5 text-sm">
          <!-- 1. What the assistant wants to do -->
          <div>
            <label class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Action Requested</label>
            <p class="mt-1 font-semibold text-slate-100">{{ approval.description }}</p>
          </div>

          <!-- 2. Which tool will be used -->
          <div class="flex items-center justify-between rounded-lg bg-slate-950/70 p-3 border border-slate-800">
            <div>
              <label class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Tool Name</label>
              <p class="font-mono text-xs text-indigo-400 font-bold">{{ approval.toolName }}</p>
            </div>
            <span class="rounded bg-slate-800 px-2 py-1 text-[10px] font-mono text-slate-300">Tool ID: {{ approval.toolName }}</span>
          </div>

          <!-- 4. Why action is needed -->
          <div>
            <label class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Action Rationale</label>
            <p class="mt-1 text-xs text-slate-300 leading-relaxed bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
              {{ approval.rationale }}
            </p>
          </div>

          <!-- 6. Potential consequences -->
          <div class="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-amber-200">
            <div class="flex items-center gap-2 text-xs font-bold text-amber-300">
              <svg class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>Potential Consequences</span>
            </div>
            <p class="mt-1 text-xs leading-relaxed text-amber-200/90">{{ approval.consequences }}</p>
          </div>

          <!-- 3. Arguments that will be passed -->
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Arguments</label>
              <button
                type="button"
                class="text-[11px] text-indigo-400 hover:underline"
                @click="showArgs = !showArgs"
              >
                {{ showArgs ? 'Hide Details' : 'Show Details' }}
              </button>
            </div>
            <pre
              v-if="showArgs"
              class="max-h-36 overflow-y-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-slate-300 border border-slate-800"
            >{{ formattedArgs }}</pre>
            <p v-else class="text-xs text-slate-400 italic">
              {{ Object.keys(approval.args || {}).length }} argument(s) configured
            </p>
          </div>
        </div>

        <!-- Modal Footer: Approve & Cancel Buttons -->
        <div class="flex items-center justify-end gap-3 border-t border-slate-800 bg-slate-950/60 p-4">
          <!-- 8. Cancel Button -->
          <button
            type="button"
            class="rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-xs font-semibold text-slate-300 transition-all hover:bg-slate-700 hover:text-white"
            @click="handleCancel"
          >
            Cancel Action
          </button>

          <!-- 7. Approve Button -->
          <button
            type="button"
            class="rounded-xl px-5 py-2.5 text-xs font-bold text-white transition-all shadow-lg flex items-center gap-2"
            :class="approveBtnClass"
            @click="handleApprove"
          >
            <span>Approve & Execute</span>
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useAgentStore } from '../store/agentStore';

const store = useAgentStore();
const showArgs = ref(true);

const approval = computed(() => store.activePendingApproval!);

const formattedArgs = computed(() => {
  try {
    return JSON.stringify(approval.value?.args || {}, null, 2);
  } catch {
    return String(approval.value?.args);
  }
});

const borderClass = computed(() => {
  const lvl = approval.value?.riskLevel;
  if (lvl === 'CRITICAL') return 'border-red-500/50 shadow-red-950/40';
  if (lvl === 'HIGH') return 'border-amber-500/50 shadow-amber-950/40';
  return 'border-indigo-500/40 shadow-indigo-950/40';
});

const iconBgClass = computed(() => {
  const lvl = approval.value?.riskLevel;
  if (lvl === 'CRITICAL') return 'bg-red-500/20 text-red-400';
  if (lvl === 'HIGH') return 'bg-amber-500/20 text-amber-400';
  return 'bg-indigo-500/20 text-indigo-400';
});

const badgeClass = computed(() => {
  const lvl = approval.value?.riskLevel;
  if (lvl === 'CRITICAL') return 'bg-red-500/20 text-red-400 border-red-500/40';
  if (lvl === 'HIGH') return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
  return 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40';
});

const approveBtnClass = computed(() => {
  const lvl = approval.value?.riskLevel;
  if (lvl === 'CRITICAL') return 'bg-red-600 hover:bg-red-500 shadow-red-900/40';
  if (lvl === 'HIGH') return 'bg-amber-600 hover:bg-amber-500 shadow-amber-900/40';
  return 'bg-brand-600 hover:bg-brand-500 shadow-brand-900/40';
});

const handleApprove = () => {
  if (approval.value) {
    store.respondToApproval(approval.value.approvalId, true);
  }
};

const handleCancel = () => {
  if (approval.value) {
    store.respondToApproval(approval.value.approvalId, false);
  }
};
</script>
