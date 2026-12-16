import { getAuthToken } from './api';

const TARGET_SAMPLE_RATE = 16000;

function downsampleFloat32ToInt16(input: Float32Array, inputSampleRate: number): Uint8Array {
  if (inputSampleRate === TARGET_SAMPLE_RATE) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return new Uint8Array(out.buffer);
  }

  const ratio = inputSampleRate / TARGET_SAMPLE_RATE;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const out = new Int16Array(newLength);

  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < out.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < input.length; i++) {
      accum += input[i];
      count++;
    }
    const sample = count > 0 ? accum / count : 0;
    const clamped = Math.max(-1, Math.min(1, sample));
    out[offsetResult] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }

  return new Uint8Array(out.buffer);
}

function computeVolumeLevel(input: Float32Array): number {
  if (input.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < input.length; i++) {
    sumSq += input[i] * input[i];
  }
  const rms = Math.sqrt(sumSq / input.length);
  return Math.min(100, Math.round(rms * 400));
}

export class DualWebAudioRecorder {
  private wsBase: string;
  private meetingId: string;
  private ws: WebSocket | null = null;
  private audioCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private tabStream: MediaStream | null = null;
  private micProcessor: ScriptProcessorNode | null = null;
  private tabProcessor: ScriptProcessorNode | null = null;
  private isRunning = false;

  public onVolumeChange?: (speaker: 'you' | 'them', volume: number) => void;
  public onTabAudioStatusChange?: (connected: boolean, message?: string) => void;

  constructor(wsBase: string, meetingId: string) {
    this.wsBase = wsBase.replace(/\/+$/, '');
    this.meetingId = meetingId;
  }

  async start(captureTabAudio: boolean): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;

    const token = await getAuthToken();
    const wsUrl = token
      ? `${this.wsBase}/ws/agent/${encodeURIComponent(this.meetingId)}?token=${encodeURIComponent(token)}`
      : `${this.wsBase}/ws/agent/${encodeURIComponent(this.meetingId)}`;

    this.ws = new WebSocket(wsUrl);
    this.ws.binaryType = 'arraybuffer';

    await new Promise<void>((resolve, reject) => {
      if (!this.ws) return reject(new Error('WebSocket not initialized'));
      this.ws.onopen = () => {
        this.ws?.send(
          JSON.stringify({
            action: 'start',
            meeting_id: this.meetingId,
            auto_loopback: captureTabAudio,
          })
        );
        resolve();
      };
      this.ws.onerror = () => reject(new Error('Failed to connect audio ingest WebSocket'));
    });

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (typeof msg.loopback_active === 'boolean') {
          this.onTabAudioStatusChange?.(msg.loopback_active, msg.loopback_info || undefined);
        }
      } catch {
        // Ignore non-JSON control messages
      }
    };

    this.audioCtx = new AudioContext();
    this.micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });

    this.attachStreamProcessor(this.micStream, 'you');

    if (captureTabAudio) {
      // Try browser tab audio capture if user didn't get server-side loopback
      try {
        await this.attachTabAudio();
      } catch {
        // User may cancel tab picker and rely on desktop agent or mic-only
      }
    }
  }

  async attachTabAudio(): Promise<boolean> {
    if (!this.audioCtx || !this.isRunning) return false;
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        stream.getTracks().forEach((t) => t.stop());
        this.onTabAudioStatusChange?.(false, 'No audio track shared from tab');
        return false;
      }

      if (this.tabStream) {
        this.tabStream.getTracks().forEach((t) => t.stop());
      }
      this.tabStream = stream;
      this.attachStreamProcessor(stream, 'them');
      this.onTabAudioStatusChange?.(true, 'Browser tab audio connected');

      audioTracks[0].onended = () => {
        this.onTabAudioStatusChange?.(false, 'Tab audio sharing stopped');
      };
      return true;
    } catch (err: any) {
      this.onTabAudioStatusChange?.(false, err?.message || 'Tab audio not connected');
      return false;
    }
  }

  private attachStreamProcessor(stream: MediaStream, speaker: 'you' | 'them'): void {
    if (!this.audioCtx) return;
    const source = this.audioCtx.createMediaStreamSource(stream);
    const processor = this.audioCtx.createScriptProcessor(4096, 1, 1);
    const sampleRate = this.audioCtx.sampleRate;
    const headerByte = speaker === 'you' ? 1 : 2;

    processor.onaudioprocess = (ev) => {
      if (!this.isRunning || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const inputData = ev.inputBuffer.getChannelData(0);
      const vol = computeVolumeLevel(inputData);
      this.onVolumeChange?.(speaker, vol);

      const pcmBytes = downsampleFloat32ToInt16(inputData, sampleRate);
      const packet = new Uint8Array(1 + pcmBytes.length);
      packet[0] = headerByte;
      packet.set(pcmBytes, 1);
      this.ws.send(packet.buffer);
    };

    const silentGain = this.audioCtx.createGain();
    silentGain.gain.value = 0;

    source.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(this.audioCtx.destination);

    if (speaker === 'you') {
      this.micProcessor = processor;
    } else {
      this.tabProcessor = processor;
    }
  }

  stop(): void {
    this.isRunning = false;

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ action: 'stop', meeting_id: this.meetingId }));
      } catch {
        // Ignore send errors while closing
      }
      this.ws.close();
    }
    this.ws = null;

    this.micProcessor?.disconnect();
    this.tabProcessor?.disconnect();
    this.micProcessor = null;
    this.tabProcessor = null;

    this.micStream?.getTracks().forEach((t) => t.stop());
    this.tabStream?.getTracks().forEach((t) => t.stop());
    this.micStream = null;
    this.tabStream = null;

    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}
