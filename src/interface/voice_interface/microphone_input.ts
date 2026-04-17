// @ts-nocheck
/**
 * PIXI V2 Microphone Engine
 * 
 * Handles raw PCM audio capture using the Web Audio API.
 * Designed for low-latency streaming to the VAD and STT modules.
 */

export class MicrophoneInput {
  private audioContext: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private processor: AudioWorkletNode | null = null;
  private onAudioCallback: (buffer: Float32Array) => void = () => {};

  /**
   * Initialize microphone capture.
   */
  public async start(callback: (buffer: Float32Array) => void): Promise<void> {
    this.onAudioCallback = callback;
    
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 16000 // Standard for AI speech models
        } 
      });

      this.audioContext = new AudioContext({ sampleRate: 16000 });
      
      // We will register the Worklet later; for now, use a ScriptProcessor or similar 
      // for a "Basic" functional start, then upgrade to Worklet for "Master" status.
      this.source = this.audioContext.createMediaStreamSource(this.stream);
      
      const bufferSize = 4096;
      const scriptProcessor = this.audioContext.createScriptProcessor(bufferSize, 1, 1);
      
      scriptProcessor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        this.onAudioCallback(new Float32Array(inputData));
      };

      this.source.connect(scriptProcessor);
      scriptProcessor.connect(this.audioContext.destination);
      
      console.log('[VOICE] Microphone listening at 16kHz.');
    } catch (err) {
      console.error('[VOICE] Failed to start microphone:', err);
      throw err;
    }
  }

  public stop(): void {
    this.stream?.getTracks().forEach(t => t.stop());
    this.audioContext?.close();
    this.stream = null;
    this.audioContext = null;
  }
}

export const micInput = new MicrophoneInput();

