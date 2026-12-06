"""FATE OVERRIDE production library (shared by all episodes)."""
from pathlib import Path
FO = Path(__file__).resolve().parents[2]          # fate-override/
REPO = FO.parent                                   # repository root (models/ lives here)
MODELS = REPO / "models"
SR = 48000
