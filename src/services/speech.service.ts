export type SpeechState = 'idle' | 'listening' | 'processing' | 'speaking' | 'error';

export interface SpeechCallbacks {
  onResult?: (transcript: string, isFinal: boolean) => void;
  onError?: (errorMessage: string, errorCode: string) => void;
  onStateChange?: (state: SpeechState) => void;
}

export class SpeechService {
  private recognition: any = null;
  private state: SpeechState = 'idle';
  private synth: SpeechSynthesis | null = null;
  private callbacks: SpeechCallbacks = {};
  private isSupported = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';
        this.isSupported = true;
        this.setupRecognitionListeners();
      }

      if ('speechSynthesis' in window) {
        this.synth = window.speechSynthesis;
      }
    }
  }

  public checkSupport(): boolean {
    return this.isSupported;
  }

  public setCallbacks(callbacks: SpeechCallbacks): void {
    this.callbacks = callbacks;
  }

  public async startListening(): Promise<void> {
    if (!this.isSupported || !this.recognition) {
      this.emitError('Speech Recognition is not supported in this browser environment.', 'NOT_SUPPORTED');
      return;
    }

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      this.updateState('listening');
      this.recognition.start();
    } catch (err: any) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        this.emitError('Microphone permission denied. Please allow microphone access in your system settings.', 'PERMISSION_DENIED');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        this.emitError('No microphone hardware detected on your device.', 'NO_HARDWARE');
      } else {
        this.emitError(`Microphone error: ${err.message || 'Unable to access audio input.'}`, 'MIC_ERROR');
      }
      this.updateState('idle');
    }
  }

  public stopListening(): void {
    if (this.recognition && this.state === 'listening') {
      this.recognition.stop();
      this.updateState('processing');
    }
  }

  public cancelListening(): void {
    if (this.recognition && this.state === 'listening') {
      this.recognition.abort();
      this.updateState('idle');
      if (this.callbacks.onResult) {
        this.callbacks.onResult('', false);
      }
    }
  }

  public speak(text: string, onEnd?: () => void): void {
    if (!this.synth || !text) return;

    this.stopSpeaking(); // Cancel any ongoing speech
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      this.updateState('speaking');
    };

    utterance.onend = () => {
      this.updateState('idle');
      if (onEnd) onEnd();
    };

    utterance.onerror = (e: any) => {
      // 'interrupted' and 'canceled' are normal user-initiated stops, not actual errors.
      if (e.error === 'interrupted' || e.error === 'canceled') {
        this.updateState('idle');
        return;
      }
      this.emitError(`Speech synthesis error: ${e.error}`, 'TTS_ERROR');
      this.updateState('idle');
    };

    this.synth.speak(utterance);
  }

  public stopSpeaking(): void {
    if (this.synth && this.synth.speaking) {
      this.synth.cancel();
      this.updateState('idle');
    }
  }

  private setupRecognitionListeners(): void {
    if (!this.recognition) return;

    this.recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcriptPart = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcriptPart;
        } else {
          interimTranscript += transcriptPart;
        }
      }

      const currentText = finalTranscript || interimTranscript;
      const isFinal = Boolean(finalTranscript);

      if (this.callbacks.onResult) {
        this.callbacks.onResult(currentText, isFinal);
      }
    };

    this.recognition.onend = () => {
      if (this.state === 'listening' || this.state === 'processing') {
        this.updateState('idle');
      }
    };

    this.recognition.onerror = (event: any) => {
      let msg = 'Speech recognition error occurred.';
      let code = 'RECOGNITION_ERROR';

      switch (event.error) {
        case 'not-allowed':
          msg = 'Microphone permission was denied by the user or browser.';
          code = 'PERMISSION_DENIED';
          break;
        case 'no-speech':
          msg = 'No speech was detected. Please try speaking again.';
          code = 'NO_SPEECH';
          break;
        case 'audio-capture':
          msg = 'No microphone was found or audio capture failed.';
          code = 'NO_HARDWARE';
          break;
        case 'network':
          msg = 'Network connection error during speech recognition.';
          code = 'NETWORK_ERROR';
          break;
        case 'aborted':
          msg = 'Speech recognition was cancelled.';
          code = 'ABORTED';
          break;
      }

      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        this.emitError(msg, code);
      }
      this.updateState('idle');
    };
  }

  private updateState(newState: SpeechState): void {
    this.state = newState;
    if (this.callbacks.onStateChange) {
      this.callbacks.onStateChange(newState);
    }
  }

  private emitError(message: string, code: string): void {
    if (this.callbacks.onError) {
      this.callbacks.onError(message, code);
    }
  }
}

export const speechService = new SpeechService();
