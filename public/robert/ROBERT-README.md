# Robert Cane the Third: animated lip-synced host (phase 1, standalone)

Files
- robert-cane.js: player module (class RobertCane, export SHAPES). One inline SVG with transforms on <g> groups and one requestAnimationFrame loop.
- robert-cane-art.js: traced vector art layers (body, head, collar, mic arm, gesture arm) plus the rig (generated).
- robert-cane.css: host and name-plate styles ("Robert Cane III / your host").
- robert-cane-lipsync.json: per clip: Piper-alignment mouth cues, a 10 ms RMS envelope, stress beats, pauses, and a question flag.
- narr/*.mp3 + manifest.json: all 24 narrator lines regenerated with alignments (same voice and settings), plus hostIntro and paCal.
- lines.json: the line texts. hostIntro uses a [pause] marker for a 0.42 s dramatic beat.
- demo.html (?lipsync=ms sets the offset, ?big for the large layout), demo.mp4, mouth-shapes.png, frame-*.jpg.
- tools/: gen-robert-voice.py (pvenv), build-cues.py, quantize.py and build-layers.py (venv), record.mjs, perf.mjs. Rhubarb cues are in cues-rhubarb/ as a fallback.

API
  import { RobertCane } from './robert-cane.js';   // plus <link rel=stylesheet href=robert-cane.css>
  const host = new RobertCane(containerEl, { lipsync: await (await fetch('robert-cane-lipsync.json')).json(), leadMs: 50 });
  await host.say('rules1', audioEl);            // 300 ms anticipation, then audio.play() and sync; resolves on 'ended'
  await host.say('rules1', { ctx, buffer, destination });   // Web Audio version
  host.sync('rules1', audioEl | { ctx, startTime } | { clock: () => seconds });  // audio already playing
  host.anticipate(300); host.stop(); host.showNamePlate(4000);
  host.setOffset(ms);   // -300..+300, saved in localStorage 'rc_lipsync_offset_ms' (per TV/browser)
The container sets the size (aspect 3:4, viewBox 864x1152).

## Voice v2: Kokoro (Dec 12, 2026)
- Voice: Kokoro-82M (hexgrad/Kokoro-82M, Apache-2.0), British pipeline (lang_code 'b'), stock voice bm_fable (no blend, no pitch shift).
- Speed: 1.05 for short lines; 0.90 for the long rules, round and winnerTa lines.
- Processing: high-pass 60 Hz, 2:1 compression, a very light room echo (23/41/67 ms at 0.10/0.07/0.045), loudnorm -16 LUFS.
- Lines: lines-v3.json, the same meaning with contractions and natural punctuation. [x] adds a phrase pause of x s; {s} sets a per-phrase speed.
- Generate with: VIRTUAL_ENV=$PWD/kvenv kvenv/bin/python tools/gen-kokoro.py --voice bm_fable --speed 1.05 --out narr --align align [keys]. Then run venv/bin/python tools/build-cues.py.
- Timing: Kokoro pred_dur per-phoneme durations, corrected by a +35 ms bias measured on paCal.
- Old Piper set: narr-piper/, align-piper/, robert-cane-lipsync-piper.json, demo-v1.mp4.

## gen-kokoro.py fixes (Dec 12, 2026, 10 PM)
- Timing scale: one Kokoro pred_dur frame is 600 samples, i.e. 25 ms. Phoneme times are now pred_dur/40; the old code used /80, which halved every timing. The start uses the same BOS correction as Kokoro's own timestamps, (pd[0]-3)/40. Checked on paCal: every p release is within 26 ms of the audio burst. build-cues.py applies a -25 ms bias.
- Cutouts: the old trim ended each phrase at Kokoro's (halved) last-phoneme time plus 0.10 s, so it chopped word tails. 29 of 70 phrase ends were hard cuts at -10 to -30 dB.
  - The phrase end is now the later of the -30 dB speech end + 0.10 s and the last real phoneme end + 0.06 s (that phoneme capped at 180 ms, to skip Kokoro's trailing hum).
  - The start keeps 70 ms of pre-roll at a -40 dB threshold.
  - Each phrase gets a 12 ms fade in and out.
  - Phrases are joined in WAV and encoded once.
- Checked with tools/check-audio.py: 0 hard cuts on 20 phrase edges.
- The enthusiasm pass (--expand/--boost/--qrise/--dyn, Praat PSOLA) is OFF by default. It was stopped and is unvalidated.
- Usage for other audio, such as questions: VIRTUAL_ENV=$PWD/kvenv kvenv/bin/python tools/gen-kokoro.py --lines <json {key: text}> --voice bm_fable --speed 1.05 --out <dir> --align <dir>/al. Lines may use [0.3] pauses and {0.9} per-phrase speed.
- Note: narr/, align/ and robert-cane-lipsync.json are still the earlier Kokoro set made with the buggy timings. Regenerate them before using.
