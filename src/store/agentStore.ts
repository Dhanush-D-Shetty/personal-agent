import { defineStore } from 'pinia';
import { ref } from 'vue';
import { ChatMessage, AgentStatus, LogEntry, PermissionRequest } from '../types';

export const useAgentStore = defineStore('agent', () => {
  const status = ref<AgentStatus>('idle');
  const activeToolAction = ref<string>('');
  const transcribedText = ref<string>('');
  const isListening = ref<boolean>(false);
  
  const messages = ref<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hello! I am ready to assist you. Type a message or speak a command.',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const logs = ref<LogEntry[]>([
    {
      id: '1',
      timestamp: new Date().toLocaleTimeString(),
      level: 'info',
      message: 'System initialized successfully.',
      source: 'System',
    },
  ]);

  const pendingPermission = ref<PermissionRequest | null>(null);

  function addMessage(message: Omit<ChatMessage, 'id' | 'timestamp'>) {
    messages.value.push({
      ...message,
      id: Date.now().toString(),
      timestamp: new Date().toLocaleTimeString(),
    });
  }

  function addLog(log: Omit<LogEntry, 'id' | 'timestamp'>) {
    logs.value.unshift({
      ...log,
      id: Date.now().toString(),
      timestamp: new Date().toLocaleTimeString(),
    });
  }

  function setStatus(newStatus: AgentStatus, actionDetail = '') {
    status.value = newStatus;
    activeToolAction.value = actionDetail;
  }

  function setTranscribedText(text: string) {
    transcribedText.value = text;
  }

  return {
    status,
    activeToolAction,
    transcribedText,
    isListening,
    messages,
    logs,
    pendingPermission,
    addMessage,
    addLog,
    setStatus,
    setTranscribedText,
  };
});
