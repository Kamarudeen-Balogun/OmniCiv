"""Voice questions: transcribe a spoken question with Whisper (Groq).

Transcription only. Whisper returns text; the text goes back to the user
for review in the chat composer, and the normal text-solve path (method
pick -> confirm parameters -> engine solve) handles everything after that.
Whisper never computes and never invents a value — it only turns speech
into the words the user then confirms.

Transport: Groq's OpenAI-compatible audio API, model
whisper-large-v3-turbo, on the GROQ_API_KEY the chat lane already uses —
no new key, no new provider. The audio is forwarded for transcription
only and is never stored — not in the database, not in storage, not in
logs.

Honest failure, by design: when the key is not configured, the audio is
not a supported format, or the provider fails, the caller gets a plain
message instead of a made-up transcript.
"""

from __future__ import annotations

import os

import httpx

GROQ_TRANSCRIBE_URL = "https://api.groq.com/openai/v1/audio/transcriptions"
MODEL = "whisper-large-v3-turbo"
MAX_AUDIO_BYTES = 10 * 1024 * 1024  # 10 MB — a ~2 minute question is far smaller
LANGUAGE = "en"

# Content types browsers produce for MediaRecorder output, mapped to the
# filename extension Groq uses to detect the format. Anything else is
# refused with a plain message before any provider call.
_CONTENT_TYPE_EXT = {
    "audio/webm": "webm",
    "video/webm": "webm",
    "audio/mp4": "m4a",
    "audio/m4a": "m4a",
    "audio/x-m4a": "m4a",
    "audio/mpeg": "mp3",
    "audio/mp3": "mp3",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/ogg": "ogg",
}


class TranscriptionFailed(Exception):
    """The provider failed; the message is plain and safe to show."""


def validate_audio(data: bytes, content_type: str) -> str:
    """Check the recording is a supported audio format inside the size limit.

    Returns the filename extension to send to Groq. Raises ValueError
    with a plain reason.
    """
    if not data:
        raise ValueError("No recording was provided.")
    if len(data) > MAX_AUDIO_BYTES:
        raise ValueError(
            "The recording is too large (over 10 MB). Ask a shorter question."
        )
    mime = (content_type or "").split(";")[0].strip().lower()
    ext = _CONTENT_TYPE_EXT.get(mime)
    if ext is None:
        raise ValueError(
            "That recording format isn't supported — use the in-app microphone, "
            "which records WebM or M4A."
        )
    return ext


def transcribe_audio(data: bytes, content_type: str) -> str:
    """Transcribe a recording to text.

    Raises ValueError (plain) for bad input or missing setup, and
    TranscriptionFailed (plain) when the provider fails.
    """
    ext = validate_audio(data, content_type)
    key = os.environ.get("GROQ_API_KEY", "").strip()
    if not key:
        raise ValueError(
            "Voice questions are not set up yet — the transcription key "
            "is missing."
        )
    try:
        res = httpx.post(
            GROQ_TRANSCRIBE_URL,
            headers={"Authorization": f"Bearer {key}"},
            files={"file": (f"question.{ext}", data, content_type)},
            data={"model": MODEL, "language": LANGUAGE, "response_format": "json"},
            timeout=120,
        )
    except Exception as exc:  # noqa: BLE001 — any transport failure is the same plain error
        raise TranscriptionFailed(
            "The recording couldn't be transcribed. Check the connection and try again."
        ) from exc
    if res.status_code != 200:
        raise TranscriptionFailed(
            "The recording couldn't be transcribed. Try speaking more clearly, "
            "or type the question in instead."
        )
    try:
        text = (res.json().get("text") or "").strip()
    except Exception as exc:  # noqa: BLE001 — any unreadable reply is the same plain error
        raise TranscriptionFailed(
            "The transcription reply couldn't be read. Try again, or type the "
            "question in instead."
        ) from exc
    if not text:
        raise TranscriptionFailed(
            "I couldn't hear anything in that recording. Try again, or type "
            "the question in instead."
        )
    return text
