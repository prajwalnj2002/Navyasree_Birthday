/**
 * Volume control that also works on iPhone and iPad, where `element.volume` is ignored:
 * there the element is routed through a Web Audio gain node instead.
 */
let context: AudioContext | null = null;
const gains = new WeakMap<HTMLMediaElement, GainNode>();
let volumeLocked: boolean | null = null;

function locked() {
  if (volumeLocked === null) {
    const probe = new Audio();
    probe.volume = 0.5;
    volumeLocked = probe.volume !== 0.5;
  }
  return volumeLocked;
}

/** Call from inside a tap or click before the element is first played. */
export function prepare(el: HTMLMediaElement) {
  if (!locked() || !window.AudioContext) return;
  context ??= new AudioContext();
  if (!gains.has(el)) {
    const gain = context.createGain();
    context.createMediaElementSource(el).connect(gain).connect(context.destination);
    gains.set(el, gain);
  }
  void context.resume();
}

export function setLevel(el: HTMLMediaElement, level: number) {
  const v = Math.min(1, Math.max(0, level));
  const gain = gains.get(el);
  if (gain) gain.gain.value = v;
  else if (el.volume !== v) el.volume = v;
}
