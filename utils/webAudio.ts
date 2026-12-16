interface ToneOptions {
  frequency: number;
  durationSeconds: number;
  waveform?: OscillatorType;
  volume?: number;
}

let audioContext: AudioContext | null = null;

export const playTone = ({
  frequency,
  durationSeconds,
  waveform = 'sine',
  volume = 0.1,
}: ToneOptions): void => {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return;

  try {
    audioContext ??= new window.AudioContext();
    const context = audioContext;
    const play = () => {
      if (context.state !== 'running') return;

      const startTime = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = waveform;
      oscillator.frequency.setValueAtTime(frequency, startTime);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSeconds);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(startTime);
      oscillator.stop(startTime + durationSeconds);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    };

    if (context.state === 'running') {
      play();
    } else {
      void context.resume().then(play).catch(() => {
        // Audio feedback is optional when autoplay restrictions block playback.
      });
    }
  } catch {
    // Audio feedback is optional when the Web Audio API is unavailable.
  }
};
