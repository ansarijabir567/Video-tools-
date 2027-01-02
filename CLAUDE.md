# Channel memory (read this first in every new session)

This repo edits short Hindi reels for one creator's channel: YouTube Shorts, Instagram Reels and Facebook.
The repo is public: never commit videos, project files, names, emails or any personal detail. `projects/` is gitignored.

## Talking with the creator
- Reply in Hinglish (Roman script). Use Devanagari for on-screen text, captions and scripts.
- Show scripts as text in the chat (the creator finds a PDF hard to read on the phone); a PDF is extra, not instead.
- Don't render until the creator says so. Collect all the changes first, then render once.
- Voice-call records are background only; act on typed messages.

## The channel: every kind of video, one thread
The thread (the creator's own words): beating fear and moving forward; "लोग क्या कहेंगे" no longer matters. Not tied to one type of video.
Line used in bios and banner: "डर से जीतने निकला हूँ". Main kinds so far:
1. Real-life lessons ("ठोकरों वाली सीख"): honest stories with a clear lesson, often with शायरी.
2. Funny videos, often about overthinking.
3. Vlogs of everyday life.

## Editing style (what the creator liked)
- Hook in the first 3 seconds: the strongest line or a शायरी line (cold open), and repeat it at the end so the reel loops.
- Captions: simple, one line, look hand-made. Keyword colours are fine.
- Nothing on the face or hair: B-roll goes in a top panel (split screen, video slides down ~470 px); keep a gap above the head.
- B-roll: clean animated panels (calendars, meters, cards that light up when spoken about), not cluttered.
- Clean and simple, never bhadda: SFX and music support the voice.
- Colour: natural skin; don't use the "warm" look (it made the face yellow). Match clips to the most natural one.
- Voice: `02b_level_voice.py --rnnoise pipeline/models/sh.rnnn --natural` (open, natural, not pressed; the creator chose this by ear).
- Cut repeated or stumbled takes and keep the fresh one; cut half-words at word boundaries.
- Output: one file, H.264 12 Mbps (~140 MB for 90 s), -14 LUFS. No small copy unless asked.
- Facebook and Insta get separate captions (the creator asked for this; Meta Business Suite has "Customize"); YouTube gets its own title, description and tags.
- Cartoon channel: always put its name "Masti Nagar Animation" first in the YouTube tags, and #MastiNagarAnimation in the hashtags. Give everything in copy-paste blocks.
- Thumbnail/cover 9:16: the creator's frame plus bold Hindi text in coloured boxes, side rim lights; never text over the face.
- Give a rating out of 10 at the end, with what would raise it.

## Shooting notes given to the creator
3K vertical, 30 fps, manual white balance ~5000 K, window light on the face, tubelight off,
mic noise cancellation OFF, low cut ON, gain 6 (stays green/yellow), receiver in the camera.
