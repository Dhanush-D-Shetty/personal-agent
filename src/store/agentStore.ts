import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import {
  AgentState,
  ChatMessage,
  ActivityItemData,
  ApprovalRequest,
  PendingApprovalRequest,
  AuditEvent,
  AppSettings,
  MessageStatus,
} from '../types';
import { speechService, SpeechState } from '../services/speech.service';

const STORAGE_KEY = 'personal_assistant_chat_history';
const SETTINGS_STORAGE_KEY = 'personal_assistant_settings_v1';

function loadPersistedSettings(): AppSettings {
  const defaults: AppSettings = {
    workspacePath: 'C:/git/personal-assistant',
    llmModel: 'gemini-1.5-flash',
    autoStartOnBoot: true,
    ttsVoiceEnabled: false,
    showDesktopCompanion: true,
    theme: 'dark',
  };

  try {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === 'object') {
          return { ...defaults, ...parsed };
        }
      }
    }
  } catch {
    // fallback
  }
  return defaults;
}

const defaultGreeting: ChatMessage = {
  id: '1',
  role: 'assistant',
  content:
    'Hello Dhanush! I am your sandboxed local personal assistant. Type a message or speak a command.',
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  status: 'completed',
  model: 'gemini-1.5-flash',
};

export const useAgentStore = defineStore('agent', () => {
  const currentState = ref<AgentState>('idle');
  const speechState = ref<SpeechState>('idle');
  const speechErrorMessage = ref<string>('');
  const isOnline = ref<boolean>(false);
  const activeToolAction = ref<string>('');
  const transcribedText = ref<string>('');
  const isSettingsOpen = ref<boolean>(false);

  const settings = ref<AppSettings>(loadPersistedSettings());

  const pendingApproval = ref<ApprovalRequest | null>(null);
  const activePendingApproval = ref<PendingApprovalRequest | null>(null);
  const auditLogs = ref<AuditEvent[]>([]);

  // Load persistent conversation state from session / local storage
  const messages = ref<ChatMessage[]>(loadPersistedMessages());

  const activities = ref<ActivityItemData[]>([
    {
      id: 'act-1',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      toolName: 'system.init',
      actionDescription: 'Application loaded. Continuous multi-turn conversation session initialized.',
      riskLevel: 'LOW',
      status: 'SUCCESS',
    },
  ]);

  // Persist messages whenever they change
  watch(
    messages,
    (newMsgs) => {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(newMsgs));
        }
      } catch {
        // ignore storage write quota errors
      }
    },
    { deep: true }
  );

  // Persist settings whenever they change
  watch(
    settings,
    (newSettings) => {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(newSettings));
        }
      } catch {
        // ignore
      }
    },
    { deep: true }
  );

  // WebSocket reference
  let socket: WebSocket | null = null;
  let currentStreamingMessage: ChatMessage | null = null;

  // Initialize Speech Service Callbacks
  speechService.setCallbacks({
    onResult: (text: string) => {
      transcribedText.value = text;
    },
    onError: (errorMessage: string) => {
      speechErrorMessage.value = errorMessage;
      addActivity({
        toolName: 'speech.microphone',
        actionDescription: errorMessage,
        riskLevel: 'MEDIUM',
        status: 'FAILED',
      });
    },
    onStateChange: (sState: SpeechState) => {
      speechState.value = sState;
      if (sState === 'listening') {
        currentState.value = 'listening';
        activeToolAction.value = 'Listening to speech...';
      } else if (sState === 'processing') {
        currentState.value = 'thinking';
        activeToolAction.value = 'Converting speech to text...';
      } else if (sState === 'speaking') {
        activeToolAction.value = 'Speaking response...';
      } else if (sState === 'idle' && currentState.value === 'listening') {
        currentState.value = 'idle';
        activeToolAction.value = '';
      }
    },
  });

  function loadPersistedMessages(): ChatMessage[] {
    try {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      }
    } catch {
      // fallback to default
    }
    return [defaultGreeting];
  }

  function initWebSocket() {
    const wsUrl = import.meta.env.VITE_AGENT_WS_URL || 'ws://127.0.0.1:8080';

    try {
      socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        isOnline.value = true;
        addActivity({
          toolName: 'websocket.connect',
          actionDescription: `Connected to Agent Sidecar core at ${wsUrl}`,
          riskLevel: 'LOW',
          status: 'SUCCESS',
        });
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleWebSocketEvent(data);
        } catch {
          // ignore invalid WS JSON
        }
      };

      socket.onclose = () => {
        isOnline.value = false;
        currentState.value = 'idle';
        setTimeout(initWebSocket, 3000);
      };

      socket.onerror = () => {
        isOnline.value = false;
      };
    } catch {
      isOnline.value = false;
    }
  }

  function handleWebSocketEvent(data: { type: string; payload: any }) {
    const { type, payload } = data;

    if (type === 'agent:status') {
      if (payload.state) {
        currentState.value = payload.state;
      }
      if (payload.action !== undefined) {
        activeToolAction.value = payload.action;
      }
      if (payload.state === 'completed' || payload.state === 'idle') {
        if (currentStreamingMessage) {
          currentStreamingMessage.status = 'completed';
          if (settings.value.ttsVoiceEnabled) {
            speechService.speak(currentStreamingMessage.content);
          }
          currentStreamingMessage = null;
        }
        if (payload.state === 'idle') {
          activeToolAction.value = '';
        }
      }
    } else if (type === 'agent:stream') {
      const chunk = payload.chunk || '';

      // If output indicates a site was opened, open the URL directly in the browser
      const urlMatch = chunk.match(/\((https?:\/\/[^\s\)]+)\)/);
      if (urlMatch && (chunk.includes('Opened') || chunk.includes('Navigated'))) {
        try {
          window.open(urlMatch[1], '_blank');
        } catch {
          // ignore popup blocker if blocked
        }
      }

      if (!currentStreamingMessage) {
        const newMsg: ChatMessage = {
          id: Date.now().toString(),
          role: 'assistant',
          content: chunk,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          status: 'streaming',
          model: settings.value.llmModel,
        };
        messages.value.push(newMsg);
        currentStreamingMessage = messages.value[messages.value.length - 1];
      } else {
        currentStreamingMessage.content += chunk;
      }
    } else if (type === 'audit:event') {
      const event = payload as AuditEvent;
      auditLogs.value.unshift(event);
      if (auditLogs.value.length > 500) {
        auditLogs.value.pop();
      }
    } else if (type === 'approval:requested') {
      activePendingApproval.value = payload as PendingApprovalRequest;
      currentState.value = 'waiting_approval';
      activeToolAction.value = `Approval required for tool "${payload.toolName}"`;
      addActivity({
        toolName: payload.toolName,
        actionDescription: `Human approval required (${payload.riskLevel} risk): ${payload.description}`,
        riskLevel: payload.riskLevel,
        status: 'PENDING',
      });
    } else if (type === 'agent:error') {
      if (currentStreamingMessage) {
        currentStreamingMessage.status = 'error';
      }
      currentStreamingMessage = null;
      currentState.value = 'error';
      addMessage({
        role: 'assistant',
        content: `⚠️ Error: ${payload.message}`,
        status: 'error',
      });
      addActivity({
        toolName: 'agent.error',
        actionDescription: payload.message,
        riskLevel: 'HIGH',
        status: 'FAILED',
      });
    }
  }

  function respondToApproval(approvalId: string, approved: boolean) {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(
        JSON.stringify({
          type: 'approval:response',
          payload: { approvalId, approved },
        })
      );
    }

    const currentReq = activePendingApproval.value;
    activePendingApproval.value = null;

    if (approved) {
      currentState.value = 'executing';
      activeToolAction.value = `User approved operation. Executing...`;
      if (currentReq) {
        addActivity({
          toolName: currentReq.toolName,
          actionDescription: `User GRANTED approval for ${currentReq.toolName}`,
          riskLevel: currentReq.riskLevel,
          status: 'SUCCESS',
        });
      }
    } else {
      currentState.value = 'idle';
      activeToolAction.value = 'Operation cancelled by user.';
      if (currentReq) {
        addActivity({
          toolName: currentReq.toolName,
          actionDescription: `User REJECTED approval for ${currentReq.toolName}`,
          riskLevel: currentReq.riskLevel,
          status: 'REJECTED',
        });
      }
    }
  }

  function setAgentState(state: AgentState, actionDetail = '') {
    currentState.value = state;
    activeToolAction.value = actionDetail;
  }

  function addMessage(msg: Omit<ChatMessage, 'id' | 'timestamp'> & { status?: MessageStatus }) {
    messages.value.push({
      ...msg,
      id: Date.now().toString(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      status: msg.status || 'sent',
    });
  }

  function addActivity(act: Omit<ActivityItemData, 'id' | 'timestamp'>) {
    activities.value.unshift({
      ...act,
      id: `act-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    });
  }

  function stopSpeaking() {
    speechService.stopSpeaking();
    speechState.value = 'idle';
    if (currentStreamingMessage) {
      currentStreamingMessage.status = 'interrupted';
    }
    if (activeToolAction.value === 'Speaking response...') {
      activeToolAction.value = '';
    }
  }

  function cancelTask() {
    stopSpeaking();
    currentState.value = 'idle';
    activeToolAction.value = 'Task cancelled by user';

    if (currentStreamingMessage) {
      currentStreamingMessage.status = 'interrupted';
      currentStreamingMessage = null;
    }

    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'agent:cancel' }));
    }

    addActivity({
      toolName: 'system.cancel',
      actionDescription: 'Cancelled active task and stopped generation',
      riskLevel: 'LOW',
      status: 'SUCCESS',
    });
  }

  async function toggleListening() {
    speechErrorMessage.value = '';
    if (speechState.value === 'speaking') {
      stopSpeaking();
      return;
    }
    if (speechState.value === 'listening') {
      speechService.stopListening();
    } else {
      await speechService.startListening();
    }
  }

  function cancelListening() {
    speechService.cancelListening();
  }

  function clearConversation() {
    stopSpeaking();
    messages.value = [defaultGreeting];

    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore
    }

    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'chat:clear' }));
    }

    addActivity({
      toolName: 'system.clear',
      actionDescription: 'Cleared persistent conversation history and reset context',
      riskLevel: 'LOW',
      status: 'SUCCESS',
    });
  }

  function handleUserCommand(userText: string) {
    if (!userText.trim()) return;

    speechService.stopSpeaking();

    addMessage({ role: 'user', content: userText, status: 'sent' });
    transcribedText.value = '';
    currentStreamingMessage = null;

    if (socket && socket.readyState === WebSocket.OPEN) {
      setAgentState('thinking', 'Sending prompt to AI Assistant...');
      socket.send(
        JSON.stringify({
          type: 'chat:message',
          payload: {
            content: userText,
            model: settings.value.llmModel,
          },
        })
      );
    } else {
      setAgentState('thinking', 'Agent sidecar offline - fallback response');
      setTimeout(() => {
        addMessage({
          role: 'assistant',
          content: 'The Agent Sidecar process is currently offline. Please ensure the sidecar server is running.',
          status: 'error',
        });
        setAgentState('idle');
      }, 500);
    }
  }

  function resolveApproval(approved: boolean) {
    if (!pendingApproval.value) return;

    const req = pendingApproval.value;
    pendingApproval.value = null;

    if (approved) {
      setAgentState('executing', `Executing ${req.toolName}...`);
      addActivity({
        toolName: req.toolName,
        actionDescription: `Approved by user: executed ${req.toolName}`,
        riskLevel: req.riskLevel,
        status: 'SUCCESS',
      });

      setTimeout(() => {
        addMessage({
          role: 'assistant',
          content: `Successfully executed \`${req.toolName}\`.`,
          status: 'completed',
        });
        setAgentState('completed');
        setTimeout(() => setAgentState('idle'), 1000);
      }, 800);
    } else {
      addActivity({
        toolName: req.toolName,
        actionDescription: `Rejected by user: ${req.toolName} cancelled`,
        riskLevel: req.riskLevel,
        status: 'REJECTED',
      });

      addMessage({
        role: 'assistant',
        content: `Operation \`${req.toolName}\` was cancelled per your instructions.`,
        status: 'completed',
      });

      setAgentState('idle');
    }
  }

  // Global Escape key listener to cancel active task, speaking, or listening
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (currentState.value === 'thinking' || currentState.value === 'executing') {
          cancelTask();
        } else if (speechState.value === 'speaking') {
          stopSpeaking();
        } else if (speechState.value === 'listening') {
          cancelListening();
        }
      }
    });
  }

  // Initialize WebSocket connection on store setup
  initWebSocket();

  return {
    currentState,
    speechState,
    speechErrorMessage,
    isOnline,
    activeToolAction,
    transcribedText,
    isSettingsOpen,
    settings,
    pendingApproval,
    activePendingApproval,
    auditLogs,
    messages,
    activities,
    setAgentState,
    addMessage,
    addActivity,
    toggleListening,
    cancelListening,
    stopSpeaking,
    cancelTask,
    clearConversation,
    handleUserCommand,
    resolveApproval,
    respondToApproval,
  };
});
