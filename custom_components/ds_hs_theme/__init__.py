"""DS-HS Theme: DS dashboard cards and themes in one integration.

When set up, this integration:
  * serves the card bundle and loads it on every dashboard (no Lovelace resource needed),
  * installs the DS Strand themes into config/themes/ds_hs_theme/ and reloads themes,
  * keeps the themes available even if configuration.yaml has no themes folder.
"""

from __future__ import annotations

import logging
import shutil
from pathlib import Path
from typing import Any

import yaml

from homeassistant.components.frontend import (
    DATA_THEMES,
    add_extra_js_url,
    remove_extra_js_url,
)
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.loader import async_get_integration

from .const import (
    DOMAIN,
    EVENT_THEMES_UPDATED,
    JS_FILE,
    THEME_FILE,
    THEMES_SUBDIR,
    URL_BASE,
)

_LOGGER = logging.getLogger(__name__)

HERE = Path(__file__).parent


def _read_themes(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as fh:
        data = yaml.safe_load(fh) or {}
    return data if isinstance(data, dict) else {}


def _write_theme_file(src: Path, dst_dir: Path) -> bool:
    """Copy the theme file into config/themes/ds_hs_theme/. Returns True if it changed."""
    dst_dir.mkdir(parents=True, exist_ok=True)
    dst = dst_dir / THEME_FILE
    new = src.read_bytes()
    if dst.exists() and dst.read_bytes() == new:
        return False
    dst.write_bytes(new)
    return True


@callback
def _ensure_themes(hass: HomeAssistant) -> None:
    """Make sure the DS themes are in Home Assistant's theme list.

    Normally they come from config/themes/ (loaded by `frontend: themes:`). If that
    folder isn't included in configuration.yaml, add them directly instead.
    """
    themes = hass.data.get(DATA_THEMES)
    ours: dict[str, Any] = hass.data.get(DOMAIN, {}).get("themes") or {}
    if themes is None or not ours:
        return
    missing = {name: theme for name, theme in ours.items() if name not in themes}
    if not missing:
        return
    themes.update(missing)
    _LOGGER.debug("Added DS themes directly: %s", ", ".join(missing))
    hass.bus.async_fire(EVENT_THEMES_UPDATED)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up DS-HS Theme from a config entry."""
    data = hass.data.setdefault(DOMAIN, {})
    integration = await async_get_integration(hass, DOMAIN)
    version = str(integration.version)

    # 1. Serve the card bundle and load it on every page.
    if not data.get("static_registered"):
        await hass.http.async_register_static_paths(
            [StaticPathConfig(URL_BASE, str(HERE / "frontend"), True)]
        )
        data["static_registered"] = True
    url = f"{URL_BASE}/{JS_FILE}?v={version}"
    add_extra_js_url(hass, url)
    data["url"] = url

    # 2. Themes: write them to config/themes/ds_hs_theme/ and reload.
    src = HERE / "themes" / THEME_FILE
    data["themes"] = await hass.async_add_executor_job(_read_themes, src)
    dst_dir = Path(hass.config.path("themes", THEMES_SUBDIR))
    try:
        changed = await hass.async_add_executor_job(_write_theme_file, src, dst_dir)
    except OSError as err:
        _LOGGER.warning("Could not write themes to %s: %s", dst_dir, err)
        changed = False
    if changed and hass.services.has_service("frontend", "reload_themes"):
        try:
            await hass.services.async_call("frontend", "reload_themes", blocking=True)
        except Exception as err:  # noqa: BLE001 - another theme file may be broken
            _LOGGER.warning("Reloading themes failed: %s", err)

    # 3. Keep them available whatever the themes configuration is.
    _ensure_themes(hass)

    @callback
    def _themes_updated(_event: Event) -> None:
        _ensure_themes(hass)

    entry.async_on_unload(hass.bus.async_listen(EVENT_THEMES_UPDATED, _themes_updated))
    _LOGGER.info("DS-HS Theme %s loaded (%s)", version, url)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Stop loading the cards (the static path stays until restart)."""
    data = hass.data.get(DOMAIN, {})
    url = data.pop("url", None)
    if url:
        try:
            remove_extra_js_url(hass, url)
        except KeyError:
            pass
    data.pop("themes", None)
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Integration removed: delete the installed theme file and reload themes."""
    dst_dir = Path(hass.config.path("themes", THEMES_SUBDIR))
    await hass.async_add_executor_job(shutil.rmtree, dst_dir, True)
    if hass.services.has_service("frontend", "reload_themes"):
        try:
            await hass.services.async_call("frontend", "reload_themes", blocking=True)
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning("Reloading themes failed: %s", err)
