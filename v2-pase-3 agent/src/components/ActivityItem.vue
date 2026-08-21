<script setup lang="ts">
import { ActivityItemData } from '../types';

defineProps<{
  activity: ActivityItemData;
}>();
</script>

<template>
  <div class="p-2.5 rounded-lg bg-dark-bg/60 border border-dark-border/40 flex flex-col gap-1 text-xs font-mono">
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2">
        <span
          class="text-[10px] font-bold px-1.5 py-0.5 rounded border"
          :class="[
            activity.riskLevel === 'HIGH' ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' :
            activity.riskLevel === 'MEDIUM' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' :
            'bg-slate-700/60 text-slate-300 border-slate-600/40'
          ]"
        >
          {{ activity.riskLevel }}
        </span>
        <span class="font-bold text-brand-400">{{ activity.toolName }}</span>
      </div>

      <span
        class="text-[10px] uppercase font-semibold"
        :class="[
          activity.status === 'SUCCESS' ? 'text-emerald-400' :
          activity.status === 'RUNNING' ? 'text-indigo-400 animate-pulse' :
          activity.status === 'PENDING' ? 'text-amber-400' :
          activity.status === 'REJECTED' ? 'text-rose-400' :
          'text-slate-400'
        ]"
      >
        {{ activity.status }}
      </span>
    </div>

    <p class="text-dark-text text-[11px] font-sans truncate mt-0.5">{{ activity.actionDescription }}</p>
    <span class="text-[10px] text-dark-muted self-end">{{ activity.timestamp }}</span>
  </div>
</template>
