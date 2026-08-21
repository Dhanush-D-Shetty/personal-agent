import { defineStore } from 'pinia';
import { ref } from 'vue';
import {
  AgentState,
  ChatMessage,
  ActivityItemData,
  ApprovalRequest,
  AppSettings,
} from '../types';

export const useAgentStore = defineStore('agent', () => {
  const currentState = ref<AgentState>('idle');
  const isOnline = ref<boolean>(true);
  const activeToolAction = ref<string>('');
  const transcribedText = ref<string>('');
  const isSettingsOpen = ref<boolean>(false);

  const settings = ref<AppSettings>({
    workspacePath: 'C:/git/personal-assistant',
    llmModel: 'gemini-3.6-flash',
    autoStartOnBoot: true,
    ttsVoiceEnabled: false,
    theme: 'dark',
  });

  const pendingApproval = ref<ApprovalRequest | null>(null);

  const messages = ref<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content:
        'Hello Dhanush! I am your sandboxed local personal assistant. I am online and ready for your commands.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const activities = ref<ActivityItemData[]>([
    {
      id: 'act-1',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      toolName: 'system.init',
      actionDescription: 'System initialized and connected to sidecar process',
      riskLevel: 'LOW',
      status: 'SUCCESS',
    },
  ]);

  function setAgentState(state: AgentState, actionDetail = '') {
    currentState.value = state;
    activeToolAction.value = actionDetail;
  }

  function addMessage(msg: Omit<ChatMessage, 'id' | 'timestamp'>) {
    messages.value.push({
      ...msg,
      id: Date.now().toString(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  }

  function addActivity(act: Omit<ActivityItemData, 'id' | 'timestamp'>) {
    activities.value.unshift({
      ...act,
      id: `act-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  }

  function toggleListening() {
    if (currentState.value === 'listening') {
      setAgentState('idle');
      transcribedText.value = 'Check git status of the current workspace';
    } else {
      setAgentState('listening', 'Microphone active - listening...');
      transcribedText.value = '';
    }
  }

  async function handleUserCommand(userText: string) {
    if (!userText.trim()) return;

    addMessage({ role: 'user', content: userText });
    transcribedText.value = '';

    const lower = userText.toLowerCase();

    // Check if user requested a risky git operation (e.g. checkout)
    if (lower.includes('checkout') || lower.includes('switch branch')) {
      setAgentState('thinking', 'Analyzing request security parameters...');
      
      setTimeout(() => {
        setAgentState('waiting_approval', 'Awaiting approval for risky operation');
        pendingApproval.value = {
          id: `req-${Date.now()}`,
          toolName: 'git.checkout',
          riskLevel: 'HIGH',
          description: 'Attempting to switch git branch to "feature/voice-control". This will affect uncommitted local files.',
          arguments: {
            branch: 'feature/voice-control',
            targetWorkspace: settings.value.workspacePath,
            force: false,
          },
        };

        addActivity({
          toolName: 'git.checkout',
          actionDescription: 'Approval requested: switch branch to feature/voice-control',
          riskLevel: 'HIGH',
          status: 'PENDING',
        });
      }, 1000);
      return;
    }

    // Standard command flow
    setAgentState('thinking', 'Querying LLM engine...');

    setTimeout(() => {
      setAgentState('executing', 'Running browser.search tool...');
      addActivity({
        toolName: 'browser.search',
        actionDescription: `Searching web for: "${userText}"`,
        riskLevel: 'LOW',
        status: 'RUNNING',
      });

      setTimeout(() => {
        addActivity({
          toolName: 'browser.search',
          actionDescription: `Search completed successfully for "${userText}"`,
          riskLevel: 'LOW',
          status: 'SUCCESS',
        });

        addMessage({
          role: 'assistant',
          content: `I processed your request: "${userText}". Here are the findings:\n\n1. Search indexed 4 web sources.\n2. Tool execution completed cleanly.\n\nSource reference: https://docs.tauri.app/v2/`,
        });

        setAgentState('completed');
        setTimeout(() => setAgentState('idle'), 1500);
      }, 1200);
    }, 1000);
  }

  function resolveApproval(approved: boolean) {
    if (!pendingApproval.value) return;

    const req = pendingApproval.value;
    pendingApproval.value = null;

    if (approved) {
      setAgentState('executing', `Executing ${req.toolName}...`);
      addActivity({
        toolName: req.toolName,
        actionDescription: `Approved by user: switched branch to ${req.arguments.branch}`,
        riskLevel: req.riskLevel,
        status: 'SUCCESS',
      });

      setTimeout(() => {
        addMessage({
          role: 'assistant',
          content: `Successfully executed \`${req.toolName}\` on branch \`${req.arguments.branch}\`. Status: Workspace clean.`,
        });
        setAgentState('completed');
        setTimeout(() => setAgentState('idle'), 1500);
      }, 1000);
    } else {
      addActivity({
        toolName: req.toolName,
        actionDescription: `Rejected by user: execution of ${req.toolName} cancelled`,
        riskLevel: req.riskLevel,
        status: 'REJECTED',
      });

      addMessage({
        role: 'assistant',
        content: `Operation \`${req.toolName}\` was cancelled per your instructions. No system files were modified.`,
      });

      setAgentState('idle');
    }
  }

  return {
    currentState,
    isOnline,
    activeToolAction,
    transcribedText,
    isSettingsOpen,
    settings,
    pendingApproval,
    messages,
    activities,
    setAgentState,
    addMessage,
    addActivity,
    toggleListening,
    handleUserCommand,
    resolveApproval,
  };
});
