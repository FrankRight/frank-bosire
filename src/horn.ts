// A short tune on the bus horn, played only when somebody presses the bus.
let audio: AudioContext | undefined;

export function horn() {
  audio ??= new AudioContext();
  void audio.resume();
  const start = audio.currentTime + 0.02;
  const notes = [
    { pitch: 392, at: 0, length: 0.11 },
    { pitch: 392, at: 0.15, length: 0.11 },
    { pitch: 523, at: 0.3, length: 0.11 },
    { pitch: 659, at: 0.45, length: 0.34 },
  ];
  for (const { pitch, at, length } of notes) {
    for (const harmony of [1, 1.26]) {
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = "sawtooth";
      tone.frequency.value = pitch * harmony;
      volume.gain.setValueAtTime(0, start + at);
      volume.gain.linearRampToValueAtTime(0.045, start + at + 0.015);
      volume.gain.setValueAtTime(0.045, start + at + length - 0.03);
      volume.gain.linearRampToValueAtTime(0, start + at + length);
      tone.connect(volume).connect(audio.destination);
      tone.start(start + at);
      tone.stop(start + at + length + 0.02);
    }
  }
}
