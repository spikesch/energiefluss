# Copyright (C) 2026 spikesch
# SPDX-License-Identifier: GPL-3.0-or-later
# Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md

"""Once after the setup dialog: say where things are (the sidebar stays as the user keeps it)."""

from __future__ import annotations

from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import PANEL_URL_PATH


def notify(hass: HomeAssistant, entry: ConfigEntry, configured: bool) -> None:
    """Tell the user where everything is."""
    german = (hass.config.language or "").lower().startswith("de")
    page = f"/{PANEL_URL_PATH}?entry={entry.entry_id}"
    if german:
        lines = [
            f"**{entry.title}** ist eingerichtet.",
            f"👉 **[Wattrio öffnen]({page})** – auch in der Seitenleiste.",
            "⚙️ Dort gehst du die Einstellungen Abschnitt für Abschnitt durch: prüfen, **Speichern**, "
            "der nächste klappt auf. Die Grafik daneben zeigt sofort, was sich ändert.",
            "🧩 Die Karte auf einem eigenen Dashboard: Dashboard bearbeiten → **Karte hinzufügen** → nach "
            "**Wattrio** suchen. (Falls sie nicht auftaucht: die Seite einmal neu laden.)",
        ]
        if not configured:
            lines.insert(1, "Es sind noch keine Sensoren zugeordnet – das geht über das ⚙️ Zahnrad oben links auf der Wattrio-Seite.")
        title = "Wattrio ist eingerichtet"
    else:
        lines = [
            f"**{entry.title}** is set up.",
            f"👉 **[Open Wattrio]({page})** – also in the sidebar.",
            "⚙️ Go through the settings there section by section: check, **Speichern** (save), the next one "
            "opens. The graphic next to it shows every change right away.",
            "🧩 The card on your own dashboard: edit the dashboard → **Add card** → search for **Wattrio**. "
            "(If it does not show up: reload the page once.)",
        ]
        if not configured:
            lines.insert(1, "No sensors assigned yet – do that with the ⚙️ gear in the top left corner of the Wattrio page.")
        title = "Wattrio is set up"
    persistent_notification.async_create(
        hass, "\n\n".join(lines), title=title, notification_id=f"energiefluss_setup_{entry.entry_id}"
    )
