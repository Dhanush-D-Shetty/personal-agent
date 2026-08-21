import { useAgentStore } from '../store/agentStore';

export function useAgent() {
  const store = useAgentStore();

  async function sendUserCommand(text: string) {
    await store.handleUserCommand(text);
  }

  function clearTranscription() {
    store.transcribedText = '';
  }

  return {
    sendUserCommand,
    clearTranscription,
  };
}
