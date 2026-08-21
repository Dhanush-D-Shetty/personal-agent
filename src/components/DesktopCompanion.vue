<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useAgentStore } from '../store/agentStore';
import CompanionMiniPanel from './CompanionMiniPanel.vue';

const store = useAgentStore();

const STORAGE_POS_KEY = 'desktop_companion_position_v1';

const pos = ref<{ x: number; y: number }>({ x: 40, y: 120 });
const isDragging = ref(false);
const isMiniPanelOpen = ref(false);
let dragStart = { x: 0, y: 0 };
let initialPos = { x: 0, y: 0 };
let hasMoved = false;

onMounted(() => {
  restoreAndClampPosition();
  window.addEventListener('resize', clampToViewport);
});

function restoreAndClampPosition() {
  try {
    const saved = localStorage.getItem(STORAGE_POS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        pos.value = { x: parsed.x, y: parsed.y };
      }
    }
  } catch {
    // fallback
  }
  clampToViewport();
}

function clampToViewport() {
  const margin = 10;
  const widgetWidth = 64;
  const widgetHeight = 64;

  const maxX = Math.max(margin, window.innerWidth - widgetWidth - margin);
  const maxY = Math.max(margin, window.innerHeight - widgetHeight - margin);

  pos.value.x = Math.max(margin, Math.min(maxX, pos.value.x));
  pos.value.y = Math.max(margin, Math.min(maxY, pos.value.y));
}

function savePosition() {
  try {
    localStorage.setItem(STORAGE_POS_KEY, JSON.stringify(pos.value));
  } catch {
    // ignore
  }
}

function handlePointerDown(e: PointerEvent) {
  isDragging.value = true;
  hasMoved = false;
  dragStart = { x: e.clientX, y: e.clientY };
  initialPos = { ...pos.value };

  (e.target as HTMLElement)?.setPointerCapture?.(e.pointerId);
}

function handlePointerMove(e: PointerEvent) {
  if (!isDragging.value) return;

  const dx = e.clientX - dragStart.x;
  const dy = e.clientY - dragStart.y;

  if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
    hasMoved = true;
  }

  pos.value.x = initialPos.x + dx;
  pos.value.y = initialPos.y + dy;
  clampToViewport();
}

function handlePointerUp(e: PointerEvent) {
  if (!isDragging.value) return;
  isDragging.value = false;
  (e.target as HTMLElement)?.releasePointerCapture?.(e.pointerId);
  savePosition();
}

function handleOrbClick() {
  if (!hasMoved) {
    isMiniPanelOpen.value = !isMiniPanelOpen.value;
  }
}

function closeCompanion() {
  store.settings.showDesktopCompanion = false;
}

function handleExpand() {
  isMiniPanelOpen.value = false;
  if (typeof window !== 'undefined') {
    try {
      window.focus();
    } catch {
      // ignore fallback
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

const statusHaloClass = computed(() => {
  if (store.speechState === 'speaking') {
    return 'border-blue-500 shadow-blue-500/50 animate-pulse';
  }
  switch (store.currentState) {
    case 'listening':
      return 'border-rose-500 shadow-rose-500/50 animate-ping';
    case 'thinking':
      return 'border-amber-500 shadow-amber-500/50 animate-spin';
    case 'executing':
      return 'border-indigo-500 shadow-indigo-500/50 animate-pulse';
    case 'completed':
      return 'border-cyan-500 shadow-cyan-500/50';
    case 'error':
      return 'border-red-500 shadow-red-500/50';
    default:
      return 'border-brand-500 shadow-brand-500/40';
  }
});
</script>

<template>
  <div
    v-if="store.settings.showDesktopCompanion"
    class="fixed z-50 select-none flex flex-col items-center gap-2 transition-shadow"
    :style="{ left: `${pos.x}px`, top: `${pos.y}px` }"
  >
    <!-- Floating AI Companion Orb Icon -->
    <div class="relative group">
      <!-- Outer Status Halo Ring -->
      <div
        class="w-16 h-16 rounded-full border-2 bg-dark-bg/80 backdrop-blur-md shadow-2xl flex items-center justify-center cursor-move transition-transform active:scale-95"
        :class="statusHaloClass"
        @pointerdown="handlePointerDown"
        @pointermove="handlePointerMove"
        @pointerup="handlePointerUp"
        @click="handleOrbClick"
      >
        <!-- Inner Glowing Orb Core -->
        <div class="w-10 h-10 rounded-full bg-gradient-to-tr from-brand-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-inner">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 text-white animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>

        <!-- Stop Speaking Overlay Button inside Orb -->
        <button
          v-if="store.speechState === 'speaking'"
          type="button"
          class="absolute -top-1 -right-1 bg-red-600 hover:bg-red-500 text-white rounded-full w-6 h-6 text-[10px] font-bold shadow-lg flex items-center justify-center animate-bounce"
          title="Stop assistant speaking"
          @click.stop="store.stopSpeaking"
        >
          🔇
        </button>
      </div>

      <!-- Quick Dismiss Button on Hover -->
      <button
        type="button"
        class="absolute -top-1 -left-1 opacity-0 group-hover:opacity-100 transition-opacity bg-dark-card border border-dark-border text-dark-muted hover:text-white rounded-full w-5 h-5 text-[10px] flex items-center justify-center shadow-md"
        title="Hide Desktop Companion"
        @click.stop="closeCompanion"
      >
        ✕
      </button>
    </div>

    <!-- Mini Conversation Panel -->
    <div v-if="isMiniPanelOpen" class="absolute top-20 left-0">
      <CompanionMiniPanel @close="isMiniPanelOpen = false" @expand="handleExpand" />
    </div>
  </div>
</template>
