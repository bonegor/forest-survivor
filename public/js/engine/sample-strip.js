// Callback-only engines and current engines which also return a Promise
// must both settle the same request. A corrupt file must not leak an
// unhandled rejection while the other codec is loading.
export function decodeSample(ctx, bytes) {
  return new Promise((ok, fail) => ctx.decodeAudioData(bytes, ok, fail)?.then(ok, fail));
}

// Strips are cut at 44.1 kHz. Compare in source frames even when the
// browser resamples the audio to match a different output device.
export function stripLead(buffer, frames, mp3) {
  const actual = buffer?.duration * 44100;
  if (Math.abs(actual - frames) <= 221) return 0;
  if (mp3) {
    // Some native MP3 decoders remove their own filter delay (529)
    // but retain the encoder lead (576) and final frame padding. Only
    // accept this exact frame count, never an arbitrary long strip.
    const padded = (Math.ceil(frames / 1152) + 1) * 1152 - 529;
    if (Math.abs(actual - padded) <= 2) return 576 / 44100;
  }
  return null;
}
