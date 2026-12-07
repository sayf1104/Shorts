"""Centrale instellingen van BeyondTheWings Studio: paden, merk, categorieën, kosten.

Geheime sleutels staan NOOIT in code: alleen in een eigen `.env` (zie `.env.example`), die niet in git komt.
"""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHANNEL_DIR = ROOT / "channels" / "beyondthewings"
PROJECTS = CHANNEL_DIR / "projects"
READY = ROOT / "output" / "ready-to-upload"
REJECTED = ROOT / "output" / "rejected"
DATA = Path(__file__).resolve().parent / "data"

try:  # .env is optioneel; zonder .env werkt alles gratis
    from dotenv import load_dotenv
    load_dotenv(ROOT / ".env")
except ImportError:
    pass

BRAND = {
    "name": "BeyondTheWings",
    "tagline": "There's more to aviation than meets the eye.",
    "navy": "#0B1A33",
    "navy_light": "#1C2E52",
    "white": "#FFFFFF",
    "red": "#D7263D",
}

CATEGORIES = {
    "mysteries": "Aviation mysteries & unusual events",
    "how_it_works": "How airplanes & aviation systems work",
    "relatable": "Relatable moments (passengers, pilots, cabin crew)",
    "facts": "Unknown aviation facts",
}

# Productieregels (de QC-module controleert ze allemaal)
RULES = {
    "width": 1080, "height": 1920, "fps": 30,
    "min_seconds": 35.0, "max_seconds": 50.0,
    "min_words": 85, "max_words": 105,
    "lufs_target": -14.0, "lufs_tolerance": 1.5, "max_true_peak": -0.5,
    "min_sources_per_claim": 2,
}

STEPS = ["research", "script", "voice", "visuals", "edit", "qc", "metadata"]


def channel() -> dict:
    return json.loads((CHANNEL_DIR / "channel.json").read_text())


def env_flag(name: str, default: bool = False) -> bool:
    return os.environ.get(name, str(default)).strip().lower() in ("1", "true", "yes", "on")


def paid_allowed() -> bool:
    """Betaalde providers staan standaard UIT. Alleen aan als de gebruiker dat zelf in .env zet."""
    return env_flag("ALLOW_PAID_PROVIDERS", False)
