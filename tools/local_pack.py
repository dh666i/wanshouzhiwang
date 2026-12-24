"""Resolve a local media directory for optional, offline lighting analysis."""
import os
from pathlib import Path

value = os.environ.get('WSZW_MEDIA')
if not value or not Path(value).is_dir():
    raise SystemExit('Set WSZW_MEDIA to the extracted local media directory.')
media = Path(value).resolve()
