<template>
  <div class="flex h-full flex-col border-l border-dark-border bg-slate-950/90 font-sans backdrop-blur-md">
    <!-- Header -->
    <div class="flex items-center justify-between border-b border-slate-800 p-3.5 bg-slate-900/80">
      <div class="flex items-center gap-2">
        <div class="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <div>
          <h3 class="text-xs font-bold text-slate-100">Activity & Audit Log</h3>
          <p class="text-[10px] text-slate-400">{{ filteredEvents.length }} event(s) recorded</p>
        </div>
      </div>

      <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400 border border-emerald-500/20">
        <span class="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
        SQLite Persistent
      </span>
    </div>

    <!-- Filters & Search Bar -->
    <div class="space-y-2 border-b border-slate-800/80 p-2.5 bg-slate-900/40">
      <!-- Search Input -->
      <div class="relative">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Filter audit events..."
          class="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
        />
        <svg class="absolute right-2.5 top-2 h-3.5 w-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      <!-- Filter Dropdown -->
      <div class="flex items-center justify-between text-[11px]">
        <select
          v-model="selectedEventType"
          class="w-full rounded border border-slate-800 bg-slate-950 px-2 py-1 text-slate-300 focus:border-indigo-500 focus:outline-none"
        >
          <option value="ALL">All Audit Event Types</option>
          <option value="USER_MESSAGE">User Prompt</option>
          <option value="AI_RESPONSE">AI Response</option>
          <option value="TOOL_REQUESTED">Tool Requested</option>
          <option value="TOOL_STARTED">Tool Started</option>
          <option value="TOOL_COMPLETED">Tool Completed</option>
          <option value="APPROVAL_REQUESTED">Approval Requested</option>
          <option value="APPROVAL_GRANTED">Approval Granted</option>
          <option value="APPROVAL_DENIED">Approval Denied</option>
          <option value="BROWSER_OPENED">Browser Opened</option>
          <option value="GIT_OPERATION">Git Operation</option>
          <option value="SYSTEM_ERROR">System Error</option>
        </select>
      </div>
    </div>

    <!-- Live Event Stream -->
    <div class="flex-1 overflow-y-auto p-2.5 space-y-2">
      <div v-if="filteredEvents.length === 0" class="py-8 text-center text-xs text-slate-500">
        No audit events recorded yet. Perform an action to see logs.
      </div>

      <div
        v-for="event in filteredEvents"
        :key="event.id"
        class="group rounded-xl border border-slate-800/80 bg-slate-900/60 p-2.5 transition-all hover:border-slate-700 hover:bg-slate-900/90"
      >
        <div class="flex items-start justify-between gap-2">
          <!-- Event Header & Badge -->
          <div class="flex items-center gap-1.5 flex-wrap">
            <span
              class="rounded px-1.5 py-0.5 text-[10px] font-bold font-mono border"
              :class="getBadgeClass(event)"
            >
              {{ event.eventType }}
            </span>
            <span v-if="event.toolName" class="font-mono text-[10px] text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/20">
              {{ event.toolName }}
            </span>
          </div>

          <!-- Time & Duration -->
          <div class="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono shrink-0">
            <span v-if="event.durationMs !== undefined" class="text-indigo-300 bg-indigo-950/60 px-1 rounded border border-indigo-900/40">
              {{ event.durationMs }}ms
            </span>
            <span>{{ formatTime(event.timestamp) }}</span>
          </div>
        </div>

        <!-- Event Description (e.g. "Thinking...", "Using browser.open...", "Browser opened.", "Checking Git status...", "Action approved.") -->
        <p class="mt-1.5 text-xs text-slate-200 leading-relaxed font-sans font-medium">
          {{ event.description }}
        </p>

        <!-- Error Message if present -->
        <div v-if="event.error" class="mt-1 text-[11px] text-red-400 font-mono bg-red-950/30 p-1.5 rounded border border-red-900/40">
          ⚠️ {{ event.error }}
        </div>

        <!-- Expandable Metadata Viewer -->
        <div v-if="event.metadata && Object.keys(event.metadata).length > 0" class="mt-1.5 pt-1.5 border-t border-slate-800/60">
          <button
            type="button"
            class="text-[10px] text-slate-400 hover:text-indigo-300 transition-colors flex items-center gap-1"
            @click="toggleExpand(event.id)"
          >
            <span>{{ expandedMap[event.id] ? 'Hide Metadata' : 'Show Metadata' }}</span>
            <svg class="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <pre
            v-if="expandedMap[event.id]"
            class="mt-1 max-h-32 overflow-y-auto rounded bg-slate-950 p-2 font-mono text-[10px] text-slate-400 border border-slate-800"
          >{{ JSON.stringify(event.metadata, null, 2) }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useAgentStore } from '../store/agentStore';
import { AuditEvent } from '../types';

const store = useAgentStore();
const searchQuery = ref('');
const selectedEventType = ref('ALL');
const expandedMap = ref<Record<string, boolean>>({});

const toggleExpand = (id: string) => {
  expandedMap.value[id] = !expandedMap.value[id];
};

const formatTime = (isoStr: string) => {
  try {
    const d = new Date(isoStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return isoStr;
  }
};

const filteredEvents = computed(() => {
  let list = store.auditLogs as AuditEvent[];

  if (selectedEventType.value !== 'ALL') {
    list = list.filter((e) => e.eventType === selectedEventType.value);
  }

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase();
    list = list.filter(
      (e) =>
        e.description.toLowerCase().includes(q) ||
        (e.toolName && e.toolName.toLowerCase().includes(q)) ||
        e.eventType.toLowerCase().includes(q)
    );
  }

  return list;
});

const getBadgeClass = (event: AuditEvent) => {
  if (event.status === 'SUCCESS') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
  if (event.status === 'FAILED') return 'bg-red-500/10 text-red-400 border-red-500/20';
  if (event.status === 'REJECTED') return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
  if (event.status === 'PENDING') return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
  return 'bg-slate-800 text-slate-300 border-slate-700';
};
</script>
