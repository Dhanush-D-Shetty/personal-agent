import { useAgentStore } from '../store/agentStore';

export function useAgent() {
  const store = useAgentStore();

  async function sendMessage(userText: string) {
    if (!userText.trim()) return;

    // 1. Add User Message to Chat
    store.addMessage({
      role: 'user',
      content: userText,
    });

    store.addLog({
      level: 'info',
      message: `User sent command: "${userText}"`,
      source: 'UserInterface',
    });

    // 2. Set Thinking State
    store.setStatus('thinking', 'Analyzing prompt...');

    // Simulate basic feedback response for initial skeleton testing
    setTimeout(() => {
      store.setStatus('executing', 'Preparing assistant response');

      setTimeout(() => {
        store.addMessage({
          role: 'assistant',
          content: `I received your command: "${userText}". The agent loop architecture is initialized and ready for tool integrations.`,
        });

        store.setStatus('idle');
        store.addLog({
          level: 'info',
          message: 'Assistant reply completed.',
          source: 'AgentCore',
        });
      }, 1000);
    }, 800);
  }

  function clearTranscribedText() {
    store.setTranscribedText('');
  }

  return {
    sendMessage,
    clearTranscribedText,
  };
}
