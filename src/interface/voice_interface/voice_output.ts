// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';

import { apiKeyManager } from '../../core/api_key_manager';

/**
 * PIXI V0 [SINGULARITY] Voice Output (Voice Interface)
 * 
 * Capability:
 * - Synthesis Relay: Coordinates text-to-speech rendering and audio playback via Advanced Cloud APIs.
 * - Interrupt Logic: Automatically pauses playback if a new high-priority intent is detected.
 */
export class PixiVoiceOutput {
  private audioContext: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private activeView: string = 'VOICE';

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // 1. Listen for text responses to synthesize from Sovereign Lexicon
    eventBus.on('interface:voice:output', (data) => {
      this.synthesizeResponse(data.text, data.persona || 'female');
    });

    // 2. Listen for Delegated Native Speech (Replacing the old Powershell)
    eventBus.on('system:speak:delegate', (data) => {
        this.synthesizeResponse(data.text, data.persona || 'female');
    });

    // 3. Track UI mode to enable Smart Muting
    eventBus.on('system:view:changed', (data) => {
        this.activeView = data.view;
    });
  }

  /**
   * Conforms text into a speech-ready audio buffer and plays it using OpenAI TTS.
   */
  public async synthesizeResponse(text: string, persona: string = 'female'): Promise<void> {
    console.log(`🎤 [VOICE:OUTPUT] Synthesizing response via Cloud API: "${text.substring(0, 30)}..."`);
    
    // SMART MUTE: If user is inside CHAT mode, do not speak out loud. 
    if (this.activeView === 'CHAT') {
        console.log(`🔇 [VOICE:OUTPUT] Smart Mute Active (Chat Mode). Skipping TTS playback.`);
        return;
    }

    eventBus.emit('voice:output:started');

    // Attempt to pull OpenAI key
    const apiKey = apiKeyManager.getKey('openai');
    if (!apiKey) {
        console.warn('⚠️ [VOICE:OUTPUT] No OpenAI key detected. Falling back to native Browser WebSpeech API.');
        this.fallbackWebSpeech(text, persona);
        return;
    }

    try {
        const voiceId = persona === 'male' ? 'onyx' : 'nova'; // Onyx (Patrick), Nova (Pixi)
        
        const response = await fetch('https://api.openai.com/v1/audio/speech', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'tts-1',
                input: text,
                voice: voiceId
            })
        });

        if (!response.ok) throw new Error(`TTS API Error: ${response.statusText}`);

        const arrayBuffer = await response.arrayBuffer();
        await this.playAudioBuffer(arrayBuffer);
    } catch (err) {
        console.error('❌ [VOICE:OUTPUT] TTS Engine Failure:', err);
        this.fallbackWebSpeech(text, persona);
    }
  }

  private async playAudioBuffer(buffer: ArrayBuffer) {
      if (!this.audioContext) {
          this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      const decodedData = await this.audioContext.decodeAudioData(buffer);
      
      if (this.currentSource) {
          this.currentSource.stop(); // Interruption Logic
      }

      this.currentSource = this.audioContext.createBufferSource();
      this.currentSource.buffer = decodedData;
      this.currentSource.connect(this.audioContext.destination);
      
      this.currentSource.onended = () => {
          eventBus.emit('voice:output:finished');
      };

      this.currentSource.start(0);
  }

  private fallbackWebSpeech(rawText: string, persona: string) {
      // 1. Language Auto-Detection Parser
      let textToSpeak = rawText;
      let detectedLangCode = 'en-US'; // Default fallback
      
      const langMatch = rawText.match(/\[LANG:([A-Z]{2})\]/i);
      if (langMatch) {
          const code = langMatch[1].toUpperCase();
          if (code === 'GU') detectedLangCode = 'gu-IN';
          else if (code === 'HI') detectedLangCode = 'hi-IN';
          else if (code === 'JA') detectedLangCode = 'ja-JP';
          else if (code === 'ES') detectedLangCode = 'es-ES';
          // strip the tag so she doesn't actually read "LANG GU" out loud
          textToSpeak = rawText.replace(/\[LANG:[A-Z]{2}\]/i, '').trim(); 
      }

      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      
      // Dynamic Emotional Pitch & Accent Control (High-Range Spectrum)
      const profile = (window as any).VoiceProfile || { pitch: 1.0, rate: 1.0, style: 'default' };

      // Fetch all installed OS/Browser voices
      const availableVoices = window.speechSynthesis.getVoices();
      let selectedVoice = null;

      // Map voice physically against the detected auto-language or forced strict style
      if (profile.lang) {
          selectedVoice = availableVoices.find(v => v.lang.includes(profile.lang));
          utterance.lang = profile.lang;
      } else {
          selectedVoice = availableVoices.find(v => v.lang.includes(detectedLangCode));
          utterance.lang = detectedLangCode;
      }

      // If a specific accent/voice was found, assign it so it doesn't default to robotic OS voice
      if (selectedVoice) {
          utterance.voice = selectedVoice;
      }

      // Apply highly granular spectrum
      utterance.pitch = profile.pitch;
      utterance.rate = profile.rate;
      
      // Additional emotional overrides (e.g., if she detects ! inside a sweet profile, spike pitch further)
      if (textToSpeak.includes('!') && profile.style === 'anime_sweet') {
          utterance.pitch += 0.2;
      }
      
      utterance.onend = () => eventBus.emit('voice:output:finished');
      window.speechSynthesis.speak(utterance);
  }

  // ==============================================================================
  // REIFIED EXPANSION HUB: High-Fidelity Voice Cloning (ElevenLabs / Bark)
  // Activated upon API key detection via apiKeyManager.
  // ==============================================================================
  private async synthesizeDeepClone(text: string, characterId: string) {
      const apiKey = apiKeyManager.getKey('elevenlabs');
      if (!apiKey) {
          console.warn(`[DEEP CLONE] Expansion key missing for ${characterId}. Falling back to standard synthesis.`);
          this.fallbackWebSpeech(text, 'female');
          return;
      }
      
      console.log(`🎤 [VOICE:CLONE] Cloning identity: ${characterId}...`);
      // Standard multi-cloud synthesis implementation would go here once key is live.
      this.fallbackWebSpeech(text, 'female');
  }
}

export const voiceOutput = new PixiVoiceOutput();
export default voiceOutput;

