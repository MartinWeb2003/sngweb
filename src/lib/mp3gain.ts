/**
 * Louder MP3s without re-encoding (the mp3gain method): every frame stores its volume as `global_gain`, in steps of
 * 1.5 dB, so raising that number makes the song louder with no loss of quality.
 *
 * Runware levels every song to -23 LUFS, about half as loud as music on streaming services. Five steps (+7.5 dB)
 * give -15.5 LUFS; the highest peak in 121 test songs was -7.3 dB, so nothing audible clips.
 */
export const SONG_GAIN_STEPS = 5;

const BITRATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const RATES = [44100, 48000, 32000];

/** Returns a louder copy, or the input itself when it isn't a plain MPEG-1 Layer III file we fully understand. */
export function louderMp3(input: Uint8Array, steps = SONG_GAIN_STEPS, onGain?: (second: number, gain: number) => void): Uint8Array {
  const out = new Uint8Array(input);
  let pos = 0;
  if (out[0] === 0x49 && out[1] === 0x44 && out[2] === 0x33) pos = 10 + ((out[6] << 21) | (out[7] << 14) | (out[8] << 7) | out[9]); // ID3v2
  let frames = 0;
  let time = 0;

  while (pos + 4 <= out.length) {
    if (out[pos] === 0x54 && out[pos + 1] === 0x41 && out[pos + 2] === 0x47) break; // "TAG" (ID3v1) at the end
    // Sync, MPEG-1, Layer III, no CRC (a CRC would have to be recomputed).
    if (out[pos] !== 0xff || out[pos + 1] !== 0xfb) return input;
    const bitrate = BITRATES[out[pos + 2] >> 4];
    const rate = RATES[(out[pos + 2] >> 2) & 3];
    if (!bitrate || !rate) return input;
    const size = Math.floor((144_000 * bitrate) / rate) + ((out[pos + 2] >> 1) & 1);
    const channels = out[pos + 3] >> 6 === 3 ? 1 : 2;
    const side = pos + 4;
    if (side + (channels === 1 ? 17 : 32) > out.length) break;

    // Side info: 9 + 5 + 4 bits (mono) or 9 + 3 + 8 bits (stereo), then 59 bits per granule and channel.
    const first = channels === 1 ? 18 : 20;
    for (let i = 0; i < 2 * channels; i++) {
      const bit = first + i * 59 + 21; // after part2_3_length (12) and big_values (9)
      const at = side + (bit >> 3);
      const shift = 8 - (bit & 7);
      const word = (out[at] << 8) | out[at + 1];
      const gain = (word >> shift) & 0xff;
      if (!gain) continue; // silence, or the Xing/Info header frame
      onGain?.(Math.floor(time), gain);
      const next = (word & ~(0xff << shift)) | (Math.min(255, gain + steps) << shift);
      out[at] = next >> 8;
      out[at + 1] = next & 0xff;
    }
    frames++;
    time += 1152 / rate;
    pos += size;
  }
  return frames > 10 ? out : input;
}

/**
 * Whether the song opens without the singer. With some seeds ACE-Step plays 5 to 10 s of quiet music before the first
 * word, whatever the prompt says. The volume numbers give it away: in 78 test previews (26 Dec 2026) the first three
 * seconds were 17 dB or more below the rest of the song in all 18 such openings, and never more than 13 dB otherwise.
 */
export function quietOpening(input: Uint8Array): boolean {
  const seconds: number[][] = [];
  louderMp3(input, 0, (sec, gain) => (seconds[sec] ??= []).push(gain));
  const level = (gains: number[]) => 20 * Math.log10(gains.reduce((sum, g) => sum + 2 ** (g / 4), 0) / gains.length);
  const rest = Array.from(seconds, (x) => x ?? []).slice(8).filter((x) => x.length).map(level).sort((a, b) => a - b);
  if (rest.length < 10) return false; // too short, or not a file we can read
  const start = seconds.slice(0, 3).flat();
  return !start.length || level(start) - rest[rest.length >> 1] < -15;
}
