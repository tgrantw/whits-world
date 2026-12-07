#!/usr/bin/env python3
"""
Generate expressive studio-quality Whit voice sprites for Whit's World
supporting ElevenLabs (recommended), OpenAI gpt-4o-mini-tts, and Microsoft Edge TTS.

Outputs:
  - public/audio/voice-core.mp3     (44.1kHz, 96kbps mono MP3)
  - public/audio/voice-colors.mp3   (44.1kHz, 96kbps mono MP3)
  - public/audio/voice-numbers.mp3  (44.1kHz, 96kbps mono MP3)
  - public/audio/voice-letters.mp3  (44.1kHz, 96kbps mono MP3)
  - src/services/voiceManifest.ts

Quick Start:
  # 1) ElevenLabs (most expressive cartoon/kid voices)
  export ELEVENLABS_API_KEY="sk_..."
  python3 scripts/generate-voice-sprites.py --search-voices "excited kid"
  python3 scripts/generate-voice-sprites.py --voice <VOICE_ID> --preview
  python3 scripts/generate-voice-sprites.py --voice <VOICE_ID>

  # 2) OpenAI gpt-4o-mini-tts (steerable acting directions, <$0.15 for all 442 clips)
  export OPENAI_API_KEY="sk-..."
  python3 scripts/generate-voice-sprites.py --provider openai --voice coral --preview
  python3 scripts/generate-voice-sprites.py --provider openai --voice coral

  # 3) Free local Edge TTS fallback (clean 96kbps, zero pitch warp)
  python3 scripts/generate-voice-sprites.py --provider edge
"""

import argparse
import asyncio
import hashlib
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
import wave
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

ROOT = Path(__file__).resolve().parent.parent
AUDIO_OUT_DIR = ROOT / "public" / "audio"
MANIFEST_OUT = ROOT / "src" / "services" / "voiceManifest.ts"
PREVIEW_OUT = ROOT / "scripts" / "voice-preview.mp3"
CACHE_ROOT = Path("/tmp/whits_world_voice_cache_studio_v2")

# Studio-grade sprite encoding (44.1kHz / 56kbps mono MP3 — crisp toddler speech, lean PWA bundle)
SAMPLE_RATE = 44100
DEFAULT_BITRATE = "56k"
GAP_MS = 220  # Generous silence gap between clips so MP3 frames never bleed
PRE_PAD_MS = 35
POST_PAD_MS = 95  # Extra tail padding so excited consonants/exclamations never clip

# Provider defaults
DEFAULT_ELEVENLABS_MODEL = "eleven_v3"
# ElevenLabs premade default voice: "Laura - Enthusiast, Quirky, Playful" (works on Free & Paid accounts!)
DEFAULT_ELEVENLABS_VOICE = "FGY2WhTYpPnrIDTdsKH5"

DEFAULT_OPENAI_MODEL = "gpt-4o-mini-tts"
DEFAULT_OPENAI_VOICE = "coral"
OPENAI_VOICES = [
    ("coral", "Warm, bright, enthusiastic & friendly (great default for kids!)"),
    ("marin", "OpenAI's highest-clarity conversational voice"),
    ("cedar", "Natural, expressive, warm storytelling voice"),
    ("nova", "Bright, upbeat, friendly youthful energy"),
    ("shimmer", "Soft, gentle, sparkling preschool narrator"),
    ("ballad", "Warm expressive storybook character voice"),
    ("verse", "Lively, animated, playful tone"),
    ("sage", "Calm, clear, encouraging guide"),
    ("alloy", "Balanced, clear neutral"),
    ("ash", "Warm male narrator"),
    ("echo", "Gentle male voice"),
    ("fable", "Playful British storybook voice"),
    ("onyx", "Deep warm storytelling voice"),
]
DEFAULT_OPENAI_INSTRUCTIONS = (
    "You are Whit, an excited, warm-hearted, playful 5-year-old cartoon gorilla "
    "cheering on your toddler best friend. Speak with bright, genuine kid happiness, "
    "smiling energy, lively upbeat inflection, and crystal-clear preschool pronunciation. "
    "Never sound flat, stiff, or robotic."
)

DEFAULT_EDGE_VOICE = "en-US-AvaNeural"
DEFAULT_EDGE_RATE = "-5%"
DEFAULT_EDGE_PITCH = "+2Hz"

PREVIEW_KEYS = [
    "hi friend",
    "you earned a star",
    "amazing job",
    "new hat unlocked",
    "pop the whale bubbles",
    "yes blue",
    "a is for apple",
    "try again",
]

EXCITED_CHEER_KEYS = {
    "hi friend",
    "let's play",
    "amazing job",
    "you earned a star",
    "new hat unlocked",
    "new friend found",
    "great job",
    "goal",
    "dance party",
    "rainbow bubble",
    "golden star",
    "awesome tracing",
    "picture saved",
    "zoo photo saved",
    "zoo playground",
    "zoo band",
    "golden fish",
    "yes",
}


def normalize_key(text: str) -> str:
    """Normalize a spoken phrase to a deterministic lookup key."""
    s = text.lower().strip()
    s = s.replace("\u2019", "'")
    s = re.sub(r"[^a-z0-9' ]+", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


# Map single letters to unambiguous spoken prompts when spoken standalone
LETTER_STANDALONE_SPEECH = {
    "A": "The letter A!",
    "B": "B!",
    "C": "C!",
    "D": "D!",
    "E": "E!",
    "F": "F!",
    "G": "G!",
    "H": "H!",
    "I": "The letter I!",
    "J": "J!",
    "K": "K!",
    "L": "L!",
    "M": "M!",
    "N": "N!",
    "O": "Oh!",
    "P": "P!",
    "Q": "Q!",
    "R": "R!",
    "S": "S!",
    "T": "T!",
    "U": "The letter U!",
    "V": "V!",
    "W": "W!",
    "X": "X!",
    "Y": "Y!",
    "Z": "Z!",
}

ALPHABET = [
    ("A", "Apple"),
    ("B", "Banana"),
    ("C", "Cow"),
    ("D", "Duck"),
    ("E", "Elephant"),
    ("F", "Frog"),
    ("G", "Giraffe"),
    ("H", "Hippo"),
    ("I", "Ice Cream"),
    ("J", "Jellyfish"),
    ("K", "Kite"),
    ("L", "Lion"),
    ("M", "Monkey"),
    ("N", "Nest"),
    ("O", "Octopus"),
    ("P", "Panda"),
    ("Q", "Queen Crown"),
    ("R", "Rainbow"),
    ("S", "Sheep"),
    ("T", "Tiger"),
    ("U", "Umbrella"),
    ("V", "Vine"),
    ("W", "Whale"),
    ("X", "Xylophone"),
    ("Y", "Yo-Yo"),
    ("Z", "Zebra"),
]

COLORS = ["Red", "Blue", "Yellow", "Green", "Orange", "Purple", "Pink", "Brown"]

COLOR_MATCH_CELEBS = [
    ("Red! Red Apple!", "Red! Red apple!"),
    ("Blue! Blue Whale!", "Blue! Blue whale!"),
    ("Green! Green Frog!", "Green! Green frog!"),
    ("Yellow! Yellow Sun!", "Yellow! Yellow sun!"),
    ("Orange! Juicy Orange!", "Orange! Juicy orange!"),
    ("Purple! Purple Grapes!", "Purple! Purple grapes!"),
    ("Pink! Pink Flower!", "Pink! Pink flower!"),
    ("Brown! Brown Bear!", "Brown! Brown bear!"),
]

NUMBER_WORDS = [
    (1, "One"),
    (2, "Two"),
    (3, "Three"),
    (4, "Four"),
    (5, "Five"),
    (6, "Six"),
    (7, "Seven"),
    (8, "Eight"),
    (9, "Nine"),
    (10, "Ten"),
]

ANIMALS = [
    "Monkey",
    "Toucan",
    "Gorilla",
    "Frog",
    "Whale",
    "Turtle",
    "Octopus",
    "Clownfish",
    "Giraffe",
    "Zebra",
    "Elephant",
    "Lion",
    "Panda",
    "Flamingo",
    "Hippo",
    "Tiger",
    "Penguin",
    "Seal",
    "Polar Bear",
    "Puffin",
    "Cow",
    "Sheep",
    "Duck",
    "Pig",
]

COUNT_PLURALS = [
    "Monkeys",
    "Elephants",
    "Penguins",
    "Lions",
    "Frogs",
    "Turtles",
    "Ducks",
    "Pandas",
]

COLORING_TITLES = [
    "Sunny Lion",
    "Happy Elephant",
    "Splashy Whale",
    "Little Penguin",
    "Tall Giraffe",
    "Whit the Gorilla",
    "Playful Monkey",
    "Bouncy Frog",
    "Sweet Panda",
    "Rainbow Turtle",
]

TOOLS_AND_STICKERS = [
    "Fill",
    "Draw",
    "Stickers",
    "Star",
    "Heart",
    "Flower",
    "Butterfly",
    "Rainbow",
    "Sun",
    "Crown",
    "Paw",
    "White",
    "Saved!",
    "Picture saved!",
]

WHIT_HATS = [
    "Natural Whit",
    "Jungle Flower",
    "Safari Sun Hat",
    "Party Hat",
    "Golden Crown",
    "Star Shades",
    "Polka Bowtie",
    "Nose Butterfly",
    "Captain Hat",
    "Rainbow Crown",
    "Chef Hat",
    "Wizard Hat",
    "Explorer Medal",
]

PICNIC_PHRASES = [
    "Watermelon",
    "Bamboo",
    "Berries",
    "Fish Treat",
    "Star Cupcake",
    "Yum! Banana!",
    "Yum! Watermelon!",
    "Yum! Bamboo!",
    "Yum! Berries!",
    "Yum! Fish Treat!",
    "Yum! Star Cupcake!",
]

PARADE_SIZE_PHRASES = [
    "Tiny Frog!",
    "Small Toucan!",
    "Medium Monkey!",
    "Big Elephant!",
    "Tiny Puffin!",
    "Small Penguin!",
    "Medium Seal!",
    "Big Polar Bear!",
    "Tiny Duck!",
    "Small Pig!",
    "Medium Sheep!",
    "Big Cow!",
    "Tiny Clownfish!",
    "Small Panda!",
    "Medium Zebra!",
    "Big Giraffe!",
    "Medium Lion!",
    "Big Hippo!",
]

NURSERY_ANIMALS = [
    "Elephant",
    "Giraffe",
    "Monkey",
    "Lion",
    "Panda",
    "Whale",
    "Hippo",
    "Tiger",
    "Zebra",
    "Turtle",
    "Gorilla",
    "Flamingo",
]

BUBBLE_AND_ACTION_PHRASES = [
    "Pop the bubbles!",
    "Pop the Whale bubbles!",
    "Pop the Turtle bubbles!",
    "Pop the Octopus bubbles!",
    "Pop the Clownfish bubbles!",
    "Pop the Frog bubbles!",
    "Rainbow bubble!",
    "Golden star!",
    "Peek-a-boo!",
    "Goal!",
    "Golden Fish!",
    "Brrr!",
    "Twinkle Twinkle!",
    "Row Your Boat!",
    "Little Lamb!",
    "Free Jam!",
    "Whit",
    "Hi friend!",
    "Let's play!",
    "Amazing job!",
    "You earned a star!",
    "New hat unlocked!",
    "New friend found!",
    "Zoo Playground!",
    "Sunny Clearing!",
    "Snowy Arctic!",
    "Coral Reef!",
    "Sunny Farm!",
    "Dance party!",
    "Zoo photo saved!",
    "Rainbow paint!",
    "Jungle Ball!",
    "Party Balloon!",
    "Gold Star!",
    "Sunshine!",
    "Awesome tracing!",
    "Follow the star!",
    "Zoo Band!",
    "Piano!",
    "Drums!",
    "Guitar!",
    "Trumpet!",
    "Marimba!",
    "Silly toys!",
]


WHIT_EXCITED_OVERRIDES: dict[str, str] = {
    "Hi friend!": "Hi friend! I'm Whit!",
    "Let's play!": "Yay! Let's play!",
    "Amazing job!": "Yay! Amazing job!",
    "You earned a star!": "Woohoo! You earned a star!",
    "New hat unlocked!": "Woohoo! New hat unlocked!",
    "New friend found!": "Yay! New friend found!",
    "Great job!": "Yay! Great job!",
    "Goal!": "Woohoo! Goal!",
    "Dance party!": "Woohoo! Dance party!",
    "Rainbow bubble!": "Whoa! Rainbow bubble!",
    "Golden star!": "Yay! Golden star!",
    "Awesome tracing!": "Yay! Awesome tracing!",
    "Picture saved!": "Yay! Picture saved!",
    "Zoo photo saved!": "Yay! Zoo photo saved!",
    "Zoo Playground!": "Yay! Zoo Playground!",
    "Zoo Band!": "Yay! Zoo Band!",
    "Golden Fish!": "Whoa! Golden fish!",
}


# Dedicated Play with Whit! Interactive Picture Storybook narration clips
# Keyed to match src/utils/adventureBuilder.ts & src/components/WhitAdventureTrail.tsx word-for-word.
STORYBOOK_TITLES = [
    "Whit's Sunny Day",
    "Whit's Big Zoo Walk",
    "Whit's Starlight Story",
    "Whit's Rainbow Morning",
    "Whit's Happy Picnic",
    "Whit's Jungle Surprise",
]

STORYBOOK_OPENERS = [
    ("One sunny morning,", "[warmly] One sunny morning..."),
    ("Next along the path,", "[warmly] Next along the path..."),
    ("At last, near the golden tree,", "[warmly] At last, near the golden tree..."),
]

# (key_source_matching_UI, spoken_elevenlabs_v3_text)
STORYBOOK_GAME_BEATS: list[tuple[str, str]] = [
    # Active page narration: action + prompt spoken seamlessly in one warm storybook take
    (
        "Whit met Monkey beside the wooden zoo puzzles. Can you help place each animal home?",
        "[warmly] Whit met Monkey beside the wooden zoo puzzles. Can you help place each animal home?",
    ),
    (
        "Whit found Giraffe giggling over a mixed-up picture. Let's piece the jungle puzzle together!",
        "[warmly] Whit found Giraffe giggling over a mixed-up picture. Let's piece the jungle puzzle together!",
    ),
    (
        "Whit saw little baby animals looking for their mamas. Can you reunite each baby with Mama?",
        "[warmly] Whit saw little baby animals looking for their mamas. Can you reunite each baby with Mama?",
    ),
    (
        "Whit met Cow lining up big, medium, and tiny friends. Let's sort the friends from small to tall!",
        "[warmly] Whit met Cow lining up big, medium, and tiny friends. Let's sort the friends from small to tall!",
    ),
    (
        "Whit heard giggles hiding behind the leafy green bushes! Peek inside the bushes to find matching pairs!",
        "[playfully] Whit heard giggles hiding behind the leafy green bushes! Peek inside the bushes to find matching pairs!",
    ),
    (
        "Whit spotted Toucan floating bright rainbow balloons! Can you tap the matching rainbow colors?",
        "[warmly] Whit spotted Toucan floating bright rainbow balloons! Can you tap the matching rainbow colors?",
    ),
    (
        "Whit found colorful crayons waiting on a sunlit table. Draw a path from each crayon to its match!",
        "[warmly] Whit found colorful crayons waiting on a sunlit table. Draw a path from each crayon to its match!",
    ),
    (
        "Whit heard little yellow ducks quacking by the pond! Let's count the zoo friends together: 1, 2, 3!",
        "[warmly] Whit heard little yellow ducks quacking by the pond! Let's count the zoo friends together: one, two, three!",
    ),
    (
        "Whit discovered shiny number blocks in the meadow. Connect each number to the matching group!",
        "[warmly] Whit discovered shiny number blocks in the meadow. Connect each number to the matching group!",
    ),
    (
        "Whit waved to Lion guarding the wooden ABC blocks! Can you find each friendly letter on safari?",
        "[warmly] Whit waved to Lion guarding the wooden A, B, C blocks! Can you find each friendly letter on safari?",
    ),
    (
        "Whit found alphabet letters playing hide-and-seek. Match each letter with its animal friend!",
        "[playfully] Whit found alphabet letters playing hide-and-seek. Match each letter with its animal friend!",
    ),
    (
        "Whit met Panda tracing glowing golden stars in the sand. Follow the glowing star with your finger!",
        "[warmly] Whit met Panda tracing glowing golden stars in the sand. Follow the glowing star with your finger!",
    ),
    (
        "Whit peeked into the sparkling blue reef with Whale! Pop the shiny bubbles floating up to the sun!",
        "[playfully] Whit peeked into the sparkling blue reef with Whale! Pop the shiny bubbles floating up to the sun!",
    ),
    (
        "Whit heard sweet xylophone notes ringing through the trees. Tap the colorful keys to play a happy song!",
        "[warmly] Whit heard sweet xylophone notes ringing through the trees. Tap the colorful keys to play a happy song!",
    ),
    (
        "Whit spread out a red gingham picnic blanket with Hippo! Pass yummy treats to all the hungry zoo friends!",
        "[warmly] Whit spread out a red gingham picnic blanket with Hippo! Pass yummy treats to all the hungry zoo friends!",
    ),
    (
        "Whit bounced a bright soccer ball across the sunny grass! Roll the ball to Lion and kick a big goal!",
        "[playfully] Whit bounced a bright soccer ball across the sunny grass! Roll the ball to Lion and kick a big goal!",
    ),
    (
        "Whit slid across the sparkly snow to visit Penguin! Help Penguin catch the falling fish!",
        "[playfully] Whit slid across the sparkly snow to visit Penguin! Help Penguin catch the falling fish!",
    ),
    (
        "Whit waved to a friendly zoo pal along the trail. Let's jump in and play together!",
        "[warmly] Whit waved to a friendly zoo pal along the trail. Let's jump in and play together!",
    ),
]

STORYBOOK_DONE_LINES: list[tuple[str, str]] = [
    (
        "Whit and Monkey snapped every wooden piece right into place!",
        "[excited] Whit and Monkey snapped every wooden piece right into place!",
    ),
    (
        "Hooray! Giraffe's picture puzzle looks brand new!",
        "[excited] Hooray! Giraffe's picture puzzle looks brand new!",
    ),
    (
        "Every baby animal gave Mama a big happy hug!",
        "[warmly] Every baby animal gave Mama a big happy hug!",
    ),
    (
        "Cow cheered as every zoo friend stood in line!",
        "[excited] Cow cheered as every zoo friend stood in line!",
    ),
    (
        "Peek-a-boo! Whit found every hiding friend!",
        "[excited] Peek-a-boo! Whit found every hiding friend!",
    ),
    (
        "Toucan and Whit filled the sky with bright colors!",
        "[excited] Toucan and Whit filled the sky with bright colors!",
    ),
    (
        "Every single color found its happy matching friend!",
        "[excited] Every single color found its happy matching friend!",
    ),
    (
        "Whit counted every single duck without missing one!",
        "[excited] Whit counted every single duck without missing one!",
    ),
    (
        "All the shiny numbers lined up in perfect order!",
        "[excited] All the shiny numbers lined up in perfect order!",
    ),
    (
        "Roar! Lion cheered for every letter you found!",
        "[excited] Roar! Lion cheered for every letter you found!",
    ),
    (
        "Lion smiled wide as every letter found its match!",
        "[warmly] Lion smiled wide as every letter found its match!",
    ),
    (
        "Sparkles flew everywhere from your golden trail!",
        "[excited] Sparkles flew everywhere from your golden trail!",
    ),
    (
        "Pop, pop, splash! Whale did a happy flip!",
        "[excited] Pop, pop, splash! Whale did a happy flip!",
    ),
    (
        "The whole jungle danced to your cheerful tune!",
        "[excited] The whole jungle danced to your cheerful tune!",
    ),
    (
        "Yum! Everyone had the happiest picnic in the zoo!",
        "[excited] Yum! Everyone had the happiest picnic in the zoo!",
    ),
    (
        "Goal!! Whit and Lion jumped for joy!",
        "[excited] Goal! Whit and Lion jumped for joy!",
    ),
    (
        "Brrr-illiant! Penguin caught a frosty mountain of fish!",
        "[excited] Brilliant! Penguin caught a frosty mountain of fish!",
    ),
    (
        "Whit cheered with a big happy smile!",
        "[excited] Whit cheered with a big happy smile!",
    ),
]

STORYBOOK_FINALE_CLIP = (
    "Hooray! Whit found the golden treasure chest and made a brand-new friend! What a wonderful day in Whit's World!",
    "[excited] Hooray! Whit found the golden treasure chest and made a brand-new friend! What a wonderful day in Whit's World!",
)


def build_sprite_specs() -> dict[str, list[tuple[str, str]]]:
    """
    Returns sprite_id -> list of (lookup_key_source, spoken_tts_text).
    """
    sprites: dict[str, list[tuple[str, str]]] = {
        "core": [],
        "colors": [],
        "numbers": [],
        "letters": [],
        "story": [],
    }

    # --- CORE: animals, colors, numbers, coloring pages/tools/stickers, hats, games, UI ---
    for c in COLORS:
        sprites["core"].append((c, f"{c}!"))
    for _, w in NUMBER_WORDS:
        sprites["core"].append((w, f"{w}!"))
    for a in ANIMALS:
        sprites["core"].append((a, f"{a}!"))
    for t in COLORING_TITLES:
        sprites["core"].append((t, f"{t}!"))
    for item in TOOLS_AND_STICKERS:
        sprites["core"].append((item, item if item.endswith("!") else f"{item}!"))
    for hat in WHIT_HATS:
        sprites["core"].append((hat, f"{hat}!"))
    for pp in PICNIC_PHRASES:
        sprites["core"].append((pp, pp if pp.endswith("!") else f"{pp}!"))
    for sp in PARADE_SIZE_PHRASES:
        sprites["core"].append((sp, sp))
    for na in NURSERY_ANIMALS:
        sprites["core"].append((f"Baby {na}!", f"Baby {na}!"))
        sprites["core"].append((f"Mama and Baby {na}!", f"Mama and Baby {na}!"))
    for bp in BUBBLE_AND_ACTION_PHRASES:
        sprites["core"].append((bp, bp if bp.endswith("!") else f"{bp}!"))
    sprites["core"].extend([
        ("Great job!", "Great job!"),
        ("Yes!", "Yes!"),
        ("Try again!", "Try again!"),
        ("ABC Sound Board!", "A, B, C Sound Board!"),
    ])

    # --- COLORS: Color Safari & Color Match sentences ---
    for c in COLORS:
        sprites["colors"].append((f"Find {c}!", f"Find {c}!"))
        sprites["colors"].append((f"Yes! {c}!", f"Yes! {c}!"))
        sprites["colors"].append((f"That's {c}!", f"That's {c}!"))
        sprites["colors"].append((f"Match {c}!", f"Match {c}!"))
    for key_src, spoken in COLOR_MATCH_CELEBS:
        sprites["colors"].append((key_src, spoken))

    # --- NUMBERS: Counting Zoo, Number Match & Trace Trail 1-10 ---
    for pl in COUNT_PLURALS:
        sprites["numbers"].append((pl, f"{pl}!"))
        sprites["numbers"].append((f"How many {pl}?", f"How many {pl}?"))
    for n, w in NUMBER_WORDS:
        sprites["numbers"].append((f"Tap number {n}!", f"Tap number {w}!"))
        sprites["numbers"].append((f"That's {w}!", f"That's {w}!"))
        sprites["numbers"].append((f"Trace {n}!", f"Trace number {w}!"))
        if n <= 8:
            sprites["numbers"].append((f"Match {w}!", f"Match {w}!"))
    sprites["numbers"].append(("Tap the animals to count!", "Tap the animals to count!"))

    # --- LETTERS: ABC Safari, Letter Match & Trace Trail A-Z ---
    seen_core = {normalize_key(k) for k, _ in sprites["core"]}
    for letter, word in ALPHABET:
        sprites["letters"].append((letter, LETTER_STANDALONE_SPEECH[letter]))
        sprites["letters"].append((f"Find {letter}!", f"Find the letter {letter}!"))
        sprites["letters"].append((f"That's {letter}!", f"That's the letter {letter}!"))
        sprites["letters"].append((f"Match {letter}!", f"Match the letter {letter}!"))
        sprites["letters"].append((f"Trace {letter}!", f"Trace the letter {letter}!"))
        sprites["letters"].append((f"{letter} is for {word}!", f"{letter}, is for {word}!"))
        if normalize_key(word) not in seen_core:
            sprites["letters"].append((word, f"{word}!"))

    # --- STORY: Play with Whit! Interactive Picture Storybook narration ---
    for title in STORYBOOK_TITLES:
        sprites["story"].append((title, f"[warmly] {title}!"))
    for key_src, spoken in STORYBOOK_OPENERS:
        sprites["story"].append((key_src, spoken))
    for key_src, spoken in STORYBOOK_GAME_BEATS:
        sprites["story"].append((key_src, spoken))
    for key_src, spoken in STORYBOOK_DONE_LINES:
        sprites["story"].append((key_src, spoken))
    sprites["story"].append(STORYBOOK_FINALE_CLIP)

    # --- SHAPES: Shape Safari recognition quiz & Shape Board ---
    sprites["shapes"] = [
        ("Shape Safari!", "[excited] Shape Safari!"),
        ("Shape Board!", "[warmly] Shape Board!"),
    ]
    shape_names = [
        "Circle",
        "Square",
        "Triangle",
        "Rectangle",
        "Star",
        "Heart",
        "Oval",
        "Diamond",
        "Crescent",
        "Pentagon",
        "Hexagon",
        "Octagon",
    ]
    for sh in shape_names:
        sprites["shapes"].append((sh, f"{sh}!"))
        sprites["shapes"].append((f"Find the {sh}!", f"[warmly] Find the {sh.lower()}!"))
        sprites["shapes"].append((f"Yes! {sh}!", f"[excited] Yes! {sh}!"))

    # Deduplicate across sprites preserving first occurrence
    global_seen: set[str] = set()
    deduped: dict[str, list[tuple[str, str]]] = {}
    for sid, items in sprites.items():
        out = []
        for k_src, spoken in items:
            nk = normalize_key(k_src)
            if nk in global_seen:
                continue
            global_seen.add(nk)
            out.append((nk, spoken))
        deduped[sid] = out
    return deduped


@dataclass
class TTSConfig:
    provider: str  # "elevenlabs" | "openai" | "edge"
    voice: str
    model: str
    api_key: str
    bitrate: str
    instructions: str
    speed: float
    stability: float
    rate: str
    pitch: str
    concurrency: int
    cache_dir: Path


def load_dotenv_files() -> None:
    """Quietly load .env and .env.local from repo root without overriding shell env."""
    for name in (".env", ".env.local"):
        path = ROOT / name
        if not path.exists():
            continue
        for raw_line in path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k and k not in os.environ:
                os.environ[k] = v


def http_request_bytes(
    url: str,
    headers: dict[str, str],
    payload: Optional[dict] = None,
    timeout: int = 45,
) -> bytes:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(
        url,
        data=data,
        headers=headers,
        method="POST" if data is not None else "GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.read()
    except urllib.error.HTTPError as exc:
        body = ""
        try:
            body = exc.read().decode("utf-8", errors="replace")[:400]
        except Exception:
            pass
        raise RuntimeError(f"HTTP {exc.code} from {url}: {body}") from exc


def strip_inline_emotion_tag(spoken: str) -> str:
    return re.sub(r"^\[[^\]]+\]\s*", "", spoken)


def format_elevenlabs_text(key: str, spoken: str, model: str) -> str:
    """Add native inline emotion cue ONLY on eleven_v3 (v2 models read brackets aloud)."""
    if spoken.startswith("["):
        return spoken if model == "eleven_v3" else strip_inline_emotion_tag(spoken)
    if model != "eleven_v3":
        return spoken
    if key in EXCITED_CHEER_KEYS or key.startswith("yes ") or key.startswith("yum "):
        return f"[excited] {spoken}"
    if key.startswith("find ") or key.startswith("how many ") or key.startswith("pop the "):
        return f"[playfully] {spoken}"
    if key == "try again" or key.startswith("that's "):
        return f"[warmly] {spoken}"
    return spoken


def build_openai_instructions(key: str, spoken: str, base_instructions: str) -> str:
    if key in EXCITED_CHEER_KEYS or key.startswith("yes "):
        return (
            f"{base_instructions} Deliver this cheer with huge joyful kid excitement, "
            "bright rising inflection, and a big smile!"
        )
    if key == "try again" or key.startswith("that's "):
        return (
            f"{base_instructions} Deliver gently and playfully like an encouraging best friend, "
            "warm and upbeat."
        )
    if spoken.endswith("?"):
        return f"{base_instructions} Deliver with bright, playful kid curiosity."
    return base_instructions


def synthesize_elevenlabs_sync(cfg: TTSConfig, key: str, spoken: str, out_mp3: Path) -> None:
    text = format_elevenlabs_text(key, spoken, cfg.model)
    qs = urllib.parse.urlencode({"output_format": "mp3_44100_128"})
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{urllib.parse.quote(cfg.voice)}?{qs}"

    if cfg.model == "eleven_v3":
        # eleven_v3 accepts discrete stability modes: 0.0 (Creative), 0.5 (Natural), 1.0 (Robust).
        # Keep ultra-short 1-letter clips and warm multi-sentence storybook narrations at 0.5 (Natural)
        # for smooth, expressive, crystal-clear storytelling articulation!
        target_stab = 0.5 if (len(spoken.strip()) <= 3 or spoken.startswith("[")) else cfg.stability
        discrete = min((0.0, 0.5, 1.0), key=lambda x: abs(x - target_stab))
        voice_settings: dict = {"stability": discrete}
    else:
        voice_settings = {
            "stability": max(0.0, min(1.0, cfg.stability)),
            "similarity_boost": 0.78,
            "style": 0.45,
            "use_speaker_boost": True,
            "speed": cfg.speed,
        }

    payload = {
        "text": text,
        "model_id": cfg.model,
        "voice_settings": voice_settings,
    }
    headers = {
        "xi-api-key": cfg.api_key,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg",
    }
    audio = http_request_bytes(url, headers=headers, payload=payload)
    out_mp3.write_bytes(audio)


def synthesize_openai_sync(cfg: TTSConfig, key: str, spoken: str, out_mp3: Path) -> None:
    clean_spoken = strip_inline_emotion_tag(spoken)
    url = "https://api.openai.com/v1/audio/speech"
    payload: dict = {
        "model": cfg.model,
        "voice": cfg.voice,
        "input": clean_spoken,
        "response_format": "mp3",
        "speed": cfg.speed,
    }
    if cfg.model.startswith("gpt-4o"):
        payload["instructions"] = build_openai_instructions(key, clean_spoken, cfg.instructions)

    headers = {
        "Authorization": f"Bearer {cfg.api_key}",
        "Content-Type": "application/json",
    }
    audio = http_request_bytes(url, headers=headers, payload=payload)
    out_mp3.write_bytes(audio)


async def synthesize_edge_async(cfg: TTSConfig, spoken: str, out_mp3: Path) -> None:
    try:
        import edge_tts  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "edge-tts is not installed. Either export ELEVENLABS_API_KEY / OPENAI_API_KEY "
            "or run: pip install edge-tts"
        ) from exc
    comm = edge_tts.Communicate(strip_inline_emotion_tag(spoken), cfg.voice, rate=cfg.rate, pitch=cfg.pitch)
    await comm.save(str(out_mp3))


def clip_cache_key(cfg: TTSConfig, key: str, spoken: str) -> str:
    if cfg.provider == "elevenlabs":
        sig = (
            f"elevenlabs|{cfg.model}|{cfg.voice}|{cfg.stability}|{cfg.speed}|"
            f"{format_elevenlabs_text(key, spoken, cfg.model)}"
        )
    elif cfg.provider == "openai":
        sig = (
            f"openai|{cfg.model}|{cfg.voice}|{cfg.speed}|"
            f"{build_openai_instructions(key, spoken, cfg.instructions)}|{spoken}"
        )
    else:
        sig = f"edge|{cfg.voice}|{cfg.rate}|{cfg.pitch}|{spoken}"
    return hashlib.sha1(sig.encode("utf-8")).hexdigest()[:16]


async def synthesize_clip(
    cfg: TTSConfig,
    sem: asyncio.Semaphore,
    key: str,
    spoken: str,
    progress: Optional[list[int]] = None,
    total_count: int = 0,
) -> tuple[str, Path]:
    h = clip_cache_key(cfg, key, spoken)
    mp3_path = cfg.cache_dir / f"{h}.mp3"
    wav_path = cfg.cache_dir / f"{h}.wav"

    if not wav_path.exists():
        async with sem:
            if not mp3_path.exists():
                for attempt in range(5):
                    try:
                        if cfg.provider == "elevenlabs":
                            await asyncio.to_thread(
                                synthesize_elevenlabs_sync, cfg, key, spoken, mp3_path
                            )
                        elif cfg.provider == "openai":
                            await asyncio.to_thread(
                                synthesize_openai_sync, cfg, key, spoken, mp3_path
                            )
                        else:
                            await synthesize_edge_async(cfg, spoken, mp3_path)
                        break
                    except Exception as exc:
                        if attempt == 4:
                            raise RuntimeError(
                                f"Failed {cfg.provider} TTS for {spoken!r}: {exc}"
                            ) from exc
                        wait = 1.2 * (attempt + 1)
                        if "HTTP 429" in str(exc):
                            wait = 2.5 * (attempt + 1)
                        await asyncio.sleep(wait)

            # Trim pure digital silence (-48dB), normalize cleanly, convert to 44.1kHz mono 16-bit PCM WAV
            af = (
                "highpass=f=75,"
                "silenceremove=start_periods=1:start_duration=0.01:start_threshold=-48dB:detection=peak,"
                "areverse,"
                "silenceremove=start_periods=1:start_duration=0.01:start_threshold=-48dB:detection=peak,"
                "areverse,"
                "loudnorm=I=-16:TP=-1.5:LRA=9"
            )
            res = subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-v",
                    "error",
                    "-i",
                    str(mp3_path),
                    "-af",
                    af,
                    "-ar",
                    str(SAMPLE_RATE),
                    "-ac",
                    "1",
                    "-c:a",
                    "pcm_s16le",
                    str(wav_path),
                ],
                capture_output=True,
                text=True,
            )
            if res.returncode != 0 or not wav_path.exists() or wav_path.stat().st_size < 100:
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-v",
                        "error",
                        "-i",
                        str(mp3_path),
                        "-ar",
                        str(SAMPLE_RATE),
                        "-ac",
                        "1",
                        "-c:a",
                        "pcm_s16le",
                        str(wav_path),
                    ],
                    check=True,
                )

    if progress is not None:
        progress[0] += 1
        if progress[0] % 40 == 0 or progress[0] == total_count:
            print(f"  Synthesized {progress[0]}/{total_count} clips...", flush=True)

    return key, wav_path


def read_wav_frames(wav_path: Path) -> bytes:
    with wave.open(str(wav_path), "rb") as wf:
        assert wf.getnchannels() == 1
        assert wf.getsampwidth() == 2
        assert wf.getframerate() == SAMPLE_RATE
        return wf.readframes(wf.getnframes())


def assemble_sprite(
    cfg: TTSConfig,
    sprite_id: str,
    entries: list[tuple[str, Path]],
) -> tuple[Path, dict[str, tuple[float, float]]]:
    bytes_per_sec = SAMPLE_RATE * 2
    gap_bytes = int((GAP_MS / 1000.0) * SAMPLE_RATE) * 2
    pre_pad_bytes = int((PRE_PAD_MS / 1000.0) * SAMPLE_RATE) * 2
    post_pad_bytes = int((POST_PAD_MS / 1000.0) * SAMPLE_RATE) * 2

    chunks: list[bytes] = [b"\x00" * gap_bytes]
    cursor_bytes = gap_bytes
    timings: dict[str, tuple[float, float]] = {}

    for key, wav_path in entries:
        pcm = read_wav_frames(wav_path)
        start_sec = (cursor_bytes - pre_pad_bytes) / bytes_per_sec
        dur_sec = (len(pcm) + pre_pad_bytes + post_pad_bytes) / bytes_per_sec
        timings[key] = (round(start_sec, 3), round(dur_sec, 3))
        chunks.append(pcm)
        chunks.append(b"\x00" * gap_bytes)
        cursor_bytes += len(pcm) + gap_bytes

    combined_wav = cfg.cache_dir / f"sprite_{sprite_id}.wav"
    with wave.open(str(combined_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(b"".join(chunks))

    out_mp3 = AUDIO_OUT_DIR / f"voice-{sprite_id}.mp3"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(combined_wav),
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "1",
            "-b:a",
            cfg.bitrate,
            "-c:a",
            "libmp3lame",
            str(out_mp3),
        ],
        check=True,
    )

    probe = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration,start_time",
            "-of",
            "json",
            str(out_mp3),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    info = json.loads(probe.stdout)["format"]
    start_offset = float(info.get("start_time", 0.0) or 0.0)
    size_kb = out_mp3.stat().st_size / 1024.0
    print(
        f"  Built voice-{sprite_id}.mp3 ({SAMPLE_RATE}Hz @ {cfg.bitrate}): "
        f"{len(entries)} clips, {float(info['duration']):.1f}s, "
        f"{size_kb:.1f} KB (start_time={start_offset:.4f}s)"
    )
    return out_mp3, timings


def list_provider_voices(provider: str, api_key: str) -> None:
    if provider == "openai":
        print("OpenAI gpt-4o-mini-tts built-in voices:")
        for v, desc in OPENAI_VOICES:
            print(f"  - {v:10s} : {desc}")
        print("\nTry: python3 scripts/generate-voice-sprites.py --provider openai --voice coral --preview")
        return

    if provider == "elevenlabs":
        if not api_key:
            print("Set ELEVENLABS_API_KEY first to list your ElevenLabs voices.", file=sys.stderr)
            sys.exit(1)
        raw = http_request_bytes(
            "https://api.elevenlabs.io/v1/voices",
            headers={"xi-api-key": api_key, "Accept": "application/json"},
        )
        data = json.loads(raw.decode("utf-8"))
        voices = data.get("voices", [])
        print(f"Your ElevenLabs account voices ({len(voices)}):")
        for v in voices:
            labels = ", ".join(f"{k}={val}" for k, val in (v.get("labels") or {}).items())
            print(f"  {v.get('voice_id', ''):24s}  {v.get('name', ''):28s}  [{labels}]")
        print(
            '\nTip: Search public kid/cartoon voices with:\n'
            '  python3 scripts/generate-voice-sprites.py --search-voices "excited kid"'
        )
        return

    print("Edge TTS US English voices: run `edge-tts --list-voices | grep en-US`")


def search_elevenlabs_voices(api_key: str, query: str) -> None:
    if not api_key:
        print("Set ELEVENLABS_API_KEY first to search ElevenLabs Voice Library.", file=sys.stderr)
        sys.exit(1)
    qs = urllib.parse.urlencode({"search": query, "language": "en", "page_size": 12})
    raw = http_request_bytes(
        f"https://api.elevenlabs.io/v1/shared-voices?{qs}",
        headers={"xi-api-key": api_key, "Accept": "application/json"},
    )
    data = json.loads(raw.decode("utf-8"))
    voices = data.get("voices", [])
    print(f"Top ElevenLabs Voice Library matches for {query!r} ({len(voices)}):")
    for v in voices:
        vid = v.get("voice_id", "")
        name = v.get("name", "")
        accent = v.get("accent", "")
        age = v.get("age", "")
        gender = v.get("gender", "")
        desc = (v.get("description") or "").replace("\n", " ")[:78]
        print(f"  {vid:24s}  {name:26s} ({gender}/{age}/{accent})")
        if desc:
            print(f"      {desc}")
    if voices:
        sample_id = voices[0].get("voice_id", "<VOICE_ID>")
        print(
            f"\nAudition any voice before building all 442 clips:\n"
            f"  python3 scripts/generate-voice-sprites.py --provider elevenlabs --voice {sample_id} --preview"
        )


def resolve_config(args: argparse.Namespace) -> TTSConfig:
    provider = args.provider
    el_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    oa_key = os.environ.get("OPENAI_API_KEY", "").strip()

    if provider == "auto":
        if el_key:
            provider = "elevenlabs"
        elif oa_key:
            provider = "openai"
        else:
            provider = "edge"

    if provider == "elevenlabs":
        api_key = el_key
        model = args.model or os.environ.get("ELEVENLABS_MODEL") or DEFAULT_ELEVENLABS_MODEL
        voice = args.voice or os.environ.get("ELEVENLABS_VOICE_ID") or DEFAULT_ELEVENLABS_VOICE
        stability = args.stability if args.stability is not None else (0.0 if model == "eleven_v3" else 0.4)
        concurrency = args.concurrency or 4
    elif provider == "openai":
        api_key = oa_key
        model = args.model or os.environ.get("OPENAI_TTS_MODEL") or DEFAULT_OPENAI_MODEL
        voice = args.voice or os.environ.get("OPENAI_VOICE") or DEFAULT_OPENAI_VOICE
        stability = 0.5
        concurrency = args.concurrency or 6
    else:
        api_key = ""
        model = args.model or "edge-tts"
        voice = args.voice or DEFAULT_EDGE_VOICE
        stability = 0.5
        concurrency = args.concurrency or 8

    safe_slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", f"{provider}_{model}_{voice}")[:64]
    return TTSConfig(
        provider=provider,
        voice=voice,
        model=model,
        api_key=api_key,
        bitrate=args.bitrate,
        instructions=args.instructions or DEFAULT_OPENAI_INSTRUCTIONS,
        speed=args.speed,
        stability=stability,
        rate=args.rate,
        pitch=args.pitch,
        concurrency=concurrency,
        cache_dir=CACHE_ROOT / safe_slug,
    )


def print_dry_run(specs: dict[str, list[tuple[str, str]]], cfg: TTSConfig) -> None:
    total_clips = sum(len(v) for v in specs.values())
    total_chars = sum(len(spoken) for items in specs.values() for _, spoken in items)
    print(f"Whit's World Voice Sprite Dry-Run ({total_clips} clips, {total_chars:,} characters)")
    for sid, items in specs.items():
        chars = sum(len(s) for _, s in items)
        print(f"  - voice-{sid}.mp3 : {len(items):3d} clips ({chars:,} chars)")
    print(f"\nActive config: provider={cfg.provider}, model={cfg.model}, voice={cfg.voice}, bitrate={cfg.bitrate} @ {SAMPLE_RATE}Hz")
    print(
        f"Estimated API usage for full build ({total_chars:,} chars):\n"
        f"  - ElevenLabs: ~{total_chars:,} credits (fits inside Free 10k/mo or $5 Starter tier)\n"
        f"  - OpenAI gpt-4o-mini-tts: ~$0.08-$0.15 total\n"
        f"  - Preview mode (--preview): only 8 clips (~180 chars)"
    )


async def run_preview(cfg: TTSConfig, specs: dict[str, list[tuple[str, str]]]) -> None:
    lookup = {k: spoken for items in specs.values() for k, spoken in items}
    chosen = [(k, lookup[k]) for k in PREVIEW_KEYS if k in lookup]
    print(
        f"Generating {len(chosen)}-clip preview with {cfg.provider} "
        f"(model={cfg.model}, voice={cfg.voice}, {SAMPLE_RATE}Hz @ {cfg.bitrate})..."
    )
    sem = asyncio.Semaphore(cfg.concurrency)
    results = await asyncio.gather(
        *[synthesize_clip(cfg, sem, k, spoken) for k, spoken in chosen]
    )

    sil_bytes = b"\x00" * int(0.45 * SAMPLE_RATE * 2)
    chunks: list[bytes] = []
    for key, wav_path in results:
        print(f"  + {key!r:24s} -> {lookup[key]!r}")
        chunks.append(read_wav_frames(wav_path))
        chunks.append(sil_bytes)

    preview_wav = cfg.cache_dir / "voice_preview.wav"
    with wave.open(str(preview_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(b"".join(chunks))

    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(preview_wav),
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "1",
            "-b:a",
            cfg.bitrate,
            "-c:a",
            "libmp3lame",
            str(PREVIEW_OUT),
        ],
        check=True,
    )
    print(f"\nPreview ready! Listen to: {PREVIEW_OUT}")
    print("If you love it, re-run without --preview to build all 442 game clips!")


async def run_full_build(
    cfg: TTSConfig,
    specs: dict[str, list[tuple[str, str]]],
    only_sprite: Optional[str] = None,
) -> None:
    target_specs = specs
    manifest: dict[str, tuple[str, float, float]] = {}

    if only_sprite:
        if only_sprite not in specs:
            raise ValueError(f"Unknown sprite bank {only_sprite!r}. Choose from {list(specs.keys())}")
        target_specs = {only_sprite: specs[only_sprite]}
        # Load existing manifest entries from all other banks so we preserve them untouched
        if MANIFEST_OUT.exists():
            existing_txt = MANIFEST_OUT.read_text(encoding="utf-8")
            for m in re.finditer(
                r'"([^"]+)":\s*\[\'([a-z]+)\',\s*([0-9.]+),\s*([0-9.]+)\]',
                existing_txt,
            ):
                k, sid, st, du = m.group(1), m.group(2), float(m.group(3)), float(m.group(4))
                if sid != only_sprite:
                    manifest[k] = (sid, st, du)

    total = sum(len(v) for v in target_specs.values())
    print(
        f"Synthesizing {total} clips with {cfg.provider} "
        f"(model={cfg.model}, voice={cfg.voice}, {SAMPLE_RATE}Hz @ {cfg.bitrate})..."
    )
    if cfg.provider == "edge":
        print(
            "  [Note] Using free Edge TTS fallback. For truly expressive non-robotic speech,\n"
            "  set ELEVENLABS_API_KEY or OPENAI_API_KEY (see scripts/VOICE_SETUP.md)."
        )

    sem = asyncio.Semaphore(cfg.concurrency)
    progress = [0]

    for sprite_id, items in target_specs.items():
        tasks = [
            synthesize_clip(cfg, sem, k, spoken, progress=progress, total_count=total)
            for k, spoken in items
        ]
        results = await asyncio.gather(*tasks)
        _, timings = assemble_sprite(cfg, sprite_id, results)
        for key, (start, dur) in timings.items():
            manifest[key] = (sprite_id, start, dur)

    voice_desc = (
        f"{cfg.provider} / {cfg.model} / voice={cfg.voice} ({SAMPLE_RATE}Hz @ {cfg.bitrate})"
    )
    lines = [
        "/*",
        " * Auto-generated by scripts/generate-voice-sprites.py",
        f" * Voice: {voice_desc}",
        " * Each entry maps a normalized spoken phrase -> [spriteId, startSec, durationSec].",
        " */",
        "",
        "export type VoiceSpriteId = 'core' | 'colors' | 'numbers' | 'letters' | 'story' | 'shapes';",
        "",
        "export const VOICE_SPRITE_URLS: Record<VoiceSpriteId, string> = {",
        "  core: './audio/voice-core.mp3',",
        "  colors: './audio/voice-colors.mp3',",
        "  numbers: './audio/voice-numbers.mp3',",
        "  letters: './audio/voice-letters.mp3',",
        "  story: './audio/voice-story.mp3',",
        "  shapes: './audio/voice-shapes.mp3',",
        "};",
        "",
        "export type VoiceClipRef = readonly [sprite: VoiceSpriteId, start: number, duration: number];",
        "",
        "export const VOICE_CLIPS: Record<string, VoiceClipRef> = {",
    ]
    for key in sorted(manifest.keys()):
        sid, start, dur = manifest[key]
        lines.append(f"  {json.dumps(key)}: ['{sid}', {start}, {dur}],")
    lines.append("};")
    lines.append("")

    MANIFEST_OUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"\nWrote {MANIFEST_OUT} with {len(manifest)} phrases!")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Generate studio-grade Whit's World voice sprites (ElevenLabs, OpenAI, or Edge TTS)."
    )
    parser.add_argument(
        "--provider",
        choices=["auto", "elevenlabs", "openai", "edge"],
        default="auto",
        help="TTS backend (default: auto-detects ELEVENLABS_API_KEY, then OPENAI_API_KEY, else edge).",
    )
    parser.add_argument(
        "--voice",
        default=None,
        help="Voice ID/name (ElevenLabs voice_id, OpenAI voice like 'coral'/'marin', or Edge voice).",
    )
    parser.add_argument(
        "--model",
        default=None,
        help="TTS model (ElevenLabs: eleven_v3 / eleven_multilingual_v2; OpenAI: gpt-4o-mini-tts).",
    )
    parser.add_argument(
        "--bitrate",
        default=DEFAULT_BITRATE,
        help=f"Output MP3 bitrate (default: {DEFAULT_BITRATE}).",
    )
    parser.add_argument(
        "--speed",
        type=float,
        default=1.03,
        help="Speech speed multiplier for OpenAI / ElevenLabs v2 (default: 1.03).",
    )
    parser.add_argument(
        "--stability",
        type=float,
        default=None,
        help="ElevenLabs stability (eleven_v3: 0.0=Creative, 0.5=Natural, 1.0=Robust; v2: 0.0-1.0).",
    )
    parser.add_argument(
        "--instructions",
        default=None,
        help="Custom OpenAI gpt-4o-mini-tts acting instructions.",
    )
    parser.add_argument("--rate", default=DEFAULT_EDGE_RATE, help="Edge TTS rate (default: -5%%).")
    parser.add_argument("--pitch", default=DEFAULT_EDGE_PITCH, help="Edge TTS pitch (default: +2Hz).")
    parser.add_argument("--concurrency", type=int, default=None, help="Max concurrent TTS requests.")
    parser.add_argument(
        "--only-sprite",
        default=None,
        help="Generate & merge only one sprite bank (e.g. 'shapes') while preserving all other banks.",
    )
    parser.add_argument(
        "--preview",
        action="store_true",
        help="Generate an 8-clip audition file (scripts/voice-preview.mp3) before building all 442 clips.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print clip counts, character totals, and estimated cost without making API calls.",
    )
    parser.add_argument(
        "--list-voices",
        action="store_true",
        help="List available voices for the selected provider and exit.",
    )
    parser.add_argument(
        "--search-voices",
        metavar="QUERY",
        default=None,
        help='Search ElevenLabs public Voice Library (e.g. --search-voices "excited kid").',
    )
    return parser.parse_args()


async def main() -> None:
    load_dotenv_files()
    args = parse_args()
    cfg = resolve_config(args)
    specs = build_sprite_specs()

    if args.search_voices:
        search_elevenlabs_voices(os.environ.get("ELEVENLABS_API_KEY", "").strip(), args.search_voices)
        return

    if args.list_voices:
        list_provider_voices(cfg.provider, cfg.api_key)
        return

    if args.dry_run:
        print_dry_run(specs, cfg)
        return

    if cfg.provider == "elevenlabs" and not cfg.api_key:
        print("Error: ELEVENLABS_API_KEY is not set (export it or place in .env.local).", file=sys.stderr)
        sys.exit(1)
    if cfg.provider == "openai" and not cfg.api_key:
        print("Error: OPENAI_API_KEY is not set (export it or place in .env.local).", file=sys.stderr)
        sys.exit(1)

    cfg.cache_dir.mkdir(parents=True, exist_ok=True)
    AUDIO_OUT_DIR.mkdir(parents=True, exist_ok=True)

    if args.preview:
        await run_preview(cfg, specs)
    else:
        await run_full_build(cfg, specs, only_sprite=args.only_sprite)


if __name__ == "__main__":
    asyncio.run(main())
