# Changelog / Änderungen

*Jede Version auf Deutsch und Englisch. / Every version in German and English.*

## 0.10.2

**Deutsch**

### ☀️ Solar-Box in Flussrichtung

Die Box unter dem Solarmodul liest sich jetzt in Flussrichtung: links die Prognose für den Rest des Tages, in der Mitte die Leistung jetzt, rechts der heutige Ertrag – mit kleinen Pfeilen dazwischen (*fehlt noch → jetzt → schon bekommen*). Die Pfeile sitzen in der Lücke zwischen den Zahlen und entfallen, wenn es zu eng wird. Ohne Prognose-Sensor stehen nur *jetzt → heute* da.

**English**

### ☀️ Solar box in flow direction

The box below the solar panel now reads in the direction of flow: the forecast for the rest of the day on the left, the power right now in the middle, today's yield on the right – with small arrows in between (*still to come → now → already harvested*). The arrows sit in the gap between the numbers and are left out when it gets too tight. Without a forecast sensor only *now → today* is shown.

## 0.10.1

**Deutsch**

### 🌙 Wolken bei Nacht

Nach Sonnenuntergang zeigen die Wetterfiguren neben dem Solarmodul ihre Nachtfassung: Bei bewölkt, Regen, Schnee, Gewitter, Wind, Nebel und Hagel lugt ein kleiner Glasmond mit Sternen hinter der Wolke hervor, die Wolke leuchtet kühler im Mondlicht. Regen, Schnee, Hagel und Blitze laufen wie am Tag. Klar zeigt weiter den Mond mit Sternen, teils bewölkt den Mond mit Wolke.

**English**

### 🌙 Clouds at night

After sunset the weather figures beside the solar panel show their night version: when cloudy, rainy, snowy, stormy, windy, foggy or hailing, a small glass moon with stars peeks out behind the cloud, and the cloud glows cooler in the moonlight. Rain, snow, hail and lightning run as by day. Clear still shows the moon with stars, partly cloudy the moon with a cloud.

## 0.10.0

**Deutsch**

### 🧩 Eigene Karten unter der Grafik

Unter *Einstellungen → Allgemein → Karten unter der Grafik* wählst du eine Ansicht eines deiner Dashboards. Die Wattrio-Seite zeigt deren Karten dann untereinander unter der Grafik – zum Beispiel eine Preis-, Wetter- oder Akku-Karte. Welche Karten es sind und in welcher Reihenfolge, bestimmst du wie gewohnt im Dashboard. Standard ist *Keine*: Von selbst erscheint nichts.

### 📈 Energy Graph abschaltbar

Neu unter *Allgemein*: *Wattrio Energy Graph unter der Grafik*. Ist der Energy Graph installiert, bleibt er wie bisher sichtbar; wer ihn auf der Wattrio-Seite nicht möchte, schaltet ihn hier aus.

**English**

### 🧩 Your own cards below the graphic

Under *Einstellungen → Allgemein → Karten unter der Grafik* (cards below the graphic) you pick a view of one of your dashboards. The Wattrio page then shows its cards one below the other under the graphic – for example a price, weather or battery card. Which cards and in which order you decide in the dashboard as usual. The default is *Keine* (none): nothing appears by itself.

### 📈 Energy Graph can be switched off

New under *Allgemein*: *Wattrio Energy Graph unter der Grafik*. If the Energy Graph is installed it stays visible as before; if you don't want it on the Wattrio page, switch it off here.

## 0.9.3

**Deutsch**

### ↩️ Preisampel wieder von der Wattrio-Seite genommen

Die Wattrio-Seite zeigt die SmartFlow Preisampel nicht mehr von selbst unter dem Energy Graph (eingeführt in 0.9.2). Wer sie sehen möchte, legt ihre Karte in ein eigenes Dashboard. Sonst ist alles wie in 0.9.1.

**English**

### ↩️ Price traffic light taken off the Wattrio page again

The Wattrio page no longer shows the SmartFlow Preisampel below the Energy Graph by itself (added in 0.9.2). If you want it, put its card on a dashboard of your own. Everything else is as in 0.9.1.

## 0.9.2

**Deutsch**

### 🚦 Preisampel auf der Wattrio-Seite

Ist die SmartFlow Preisampel eingerichtet, zeigt die Wattrio-Seite ihre Karte jetzt unter dem Energy Graph – mit Akkus, Netzbezug und PV aus Wattrio. Ohne Preisampel ändert sich nichts.

**English**

### 🚦 Price traffic light on the Wattrio page

When the SmartFlow Preisampel is set up, the Wattrio page now shows its card below the Energy Graph – with batteries, grid import and PV from Wattrio. Without the Preisampel nothing changes.

## 0.9.1

**Deutsch**

### 🌧️ Wetter bewegt sich immer

Die Wetterfigur neben dem Solarmodul schwebt jetzt sichtbar auf und ab, und Regen, Schnee, Hagel und Blitze laufen immer – auch wenn im System „Bewegung reduzieren“ bzw. „Animationen aus“ eingestellt ist (unter Windows oft der Fall). Vorher stand die Szene dann still.

**English**

### 🌧️ Weather always moves

The weather figure beside the solar panel now floats visibly up and down, and rain, snow, hail and lightning always run – also when the system asks to reduce motion or has animations turned off (often the case on Windows). Before, the scene stood still then.

## 0.9.0

**Deutsch**

### 🌦️ Wetter neben dem Solarmodul

Die Glas-Karte zeigt rechts neben dem Solarmodul das aktuelle Wetter als kleine Glasfigur mit der Temperatur darunter: Sonne, Mond, Wolken, Regen, Starkregen, Schnee, Schneeregen, Hagel, Gewitter, Nebel und Wind. Die Szene bewegt sich – Regen und Schnee fallen, Blitze zucken, die Sonne dreht ihre Strahlen. Bei „Bewegung reduzieren“ steht sie still. Ein Tippen öffnet die Wetterdetails von Home Assistant.

### ⛅ Wetterdienst wählen

Die Einrichtung fragt, welches Wetter die Karte zeigen soll: **Met.no**, das Home Assistant selbst mitbringt, oder einen anderen schon eingerichteten Dienst wie **MeteoSchweiz**, Open-Meteo oder DWD – oder keins. Ändern lässt es sich jederzeit unter *Einstellungen → Allgemein*. Den Ort kennt Home Assistant schon, eine Postleitzahl braucht es nicht. In YAML geht auch `weather_entity: weather.…` (`false` = aus).

### ✨ Schriftzug mittig

Auf der Wattrio-Seite steht „Wattrio Energiefluss“ jetzt mittig zwischen Wetter und Haus.

**English**

### 🌦️ Weather beside the solar panel

The glass card shows the current weather right of the solar panel as a small glass figure with the temperature below: sun, moon, clouds, rain, heavy rain, snow, sleet, hail, thunderstorm, fog and wind. The scene moves – rain and snow fall, lightning flashes, the sun turns its rays. With "reduce motion" it stands still. A tap opens Home Assistant's weather details.

### ⛅ Choose the weather service

The setup asks which weather the card shows: **Met.no**, which comes with Home Assistant, or another service already set up, such as **MeteoSwiss**, Open-Meteo or DWD – or none. It can be changed at any time under *settings → general*. Home Assistant already knows the location, no postcode needed. In YAML, `weather_entity: weather.…` works too (`false` = off).

### ✨ Wordmark centred

On the Wattrio page, "Wattrio Energiefluss" now sits centred between the weather and the house.

## 0.8.4

**Deutsch**

### ✨ Schriftzug „Wattrio Energiefluss“

Die Wattrio-Seite schreibt jetzt **„Wattrio Energiefluss“** in Glasbuchstaben in die Karte, eine Stufe kleiner als bisher.

**English**

### ✨ Wordmark "Wattrio Energiefluss"

The Wattrio page now writes **"Wattrio Energiefluss"** in glass letters into the card, one step smaller than before.

## 0.8.3

**Deutsch**

### ⚡ Einspeisung mit Minus

Speist die Anlage ins Netz ein, zeigt die Netz-Kachel die Leistung jetzt negativ, z. B. **„-1,20 kW“** – in der Glas- und in der klassischen Karte. Bezug bleibt positiv.

**English**

### ⚡ Feed-in with a minus

While the system feeds into the grid, the grid tile now shows the power as a negative value, e.g. **"-1,20 kW"** – in the glass and in the classic card. Import stays positive.

## 0.8.2

**Deutsch**

### 📈 Platz für den Energy Graph

Ist die optionale Karte **Wattrio Energy Graph** als Dashboard-Ressource installiert, zeigt die Wattrio-Seite sie unter dem Energiefluss – mit den Akkus, der PV, dem Netzbezug und dem Strompreis dieser Anlage. Ohne die Erweiterung ändert sich nichts.

**English**

### 📈 Room for the Energy Graph

When the optional card **Wattrio Energy Graph** is installed as a dashboard resource, the Wattrio page shows it below the energy flow – with this installation's batteries, PV, grid import and electricity price. Without the extension nothing changes.

## 0.8.1

**Deutsch**

### 🔋 Restzeit an den Akkus

Jeder Akku zeigt jetzt, wie lange er noch braucht: **„voll in 2:47 h“** beim Laden, **„leer in 1:45 h“** beim Entladen – in der Glas- und in der klassischen Karte.

- Gerechnet wird mit **70 % der aktuellen Leistung und 30 % ihres Mittels der letzten 10 Minuten**. So springt die Zeit nicht bei jeder kurzen Spitze, eine anhaltende Änderung zeigt sich aber sofort. Die Minuten vor dem Öffnen der Karte holt Wattrio aus dem Verlauf von Home Assistant.
- Fährst du mit der Maus über die Zeit, siehst du, mit welcher Leistung gerechnet wurde.
- Keine Zeit erscheint, wenn der Akku ruht, keine Kapazität eingetragen ist oder es länger als 99 Stunden dauern würde.
- Gerechnet wird bis 0 % bzw. 100 %; eine Mindestladung, unter die dein Akku nicht entlädt, ist nicht berücksichtigt.

### 📋 Aufklappen ohne Umskalieren

Klappst du in der Glas-Karte eine lange Verbraucherliste auf („+ N weitere“), bleibt die Karte so groß wie sie ist – nichts wird mehr kleiner gerechnet, das Dashboard springt nicht. Was nicht hineinpasst, ragt unten über die Karten darunter, bis du die Liste mit „− weniger“ wieder zuklappst.

**English**

### 🔋 Time left on the batteries

Every battery now shows how long it still needs: **"voll in 2:47 h"** (full in) while charging, **"leer in 1:45 h"** (empty in) while discharging – in the glass and in the classic card.

- It is worked out with **70 % of the power right now and 30 % of its mean over the last 10 minutes**. A short spike does not make the time jump, but a lasting change shows at once. The minutes before the card was opened come from Home Assistant's history.
- Hover over the time to see the power it was worked out with.
- No time is shown while the battery rests, without a capacity, or beyond 99 hours.
- It counts down to 0 % or up to 100 %; a minimum charge your battery keeps is not taken into account.

### 📋 Unfolding without rescaling

When you unfold a long load list in the glass card ("+ N weitere"), the card keeps its size – nothing gets scaled down any more and the dashboard does not jump. What does not fit hangs out over the cards below until you fold the list again with "− weniger".

## 0.8.0

**Deutsch**

### ⚡ Start mit den Sensoren des Energie-Dashboards

Wer das Energie-Dashboard von Home Assistant schon eingerichtet hat, fängt mit Wattrio nicht mehr leer an. Der Einrichtungsdialog fragt jetzt zusätzlich: **„Sensoren aus dem Energie-Dashboard übernehmen“** (vorausgewählt). Die Frage erscheint nur, wenn das Energie-Dashboard etwas zum Strom enthält.

Übernommen werden:

- **Netz** – ein Sensor mit Vorzeichen oder getrennte Sensoren für Bezug und Einspeisung, inklusive umgekehrtem Vorzeichen.
- **Photovoltaik** – jeder Solar-Eintrag wird ein String (höchstens 4).
- **Akkus** – Leistung (ein Sensor oder getrennt Laden / Entladen), Ladestand, Kapazität und Name. Das Vorzeichen wird auf Wattrios Konvention umgestellt.
- **Hausverbrauch**, **Strompreis** (z. B. Tibber) und **Einspeisevergütung** – ein fester Betrag wird von €/kWh in ct/kWh umgerechnet.
- **Einzelne Geräte** – als Verbraucher mit dem Namen aus dem Energie-Dashboard. Die **Wallbox** wird erkannt, verschiebbare Geräte (Waschmaschine, Trockner, Spülmaschine, Pool, Warmwasser, Klima …) landen bei den **Zusatzverbrauchern**, der Rest in der **Grundlast**. „Gemessen von“ wird zu „enthalten in“, damit nichts doppelt zählt.

Das Energie-Dashboard rechnet in Energie (kWh), Wattrio zeigt Leistung (W). Kennt das Energie-Dashboard eigene Leistungssensoren (neuere Home-Assistant-Versionen), nimmt Wattrio diese direkt. Sonst sucht es den Leistungssensor hinter dem Zähler – über Helfer (Riemann-Summe, Verbrauchszähler) oder als einzigen Leistungssensor desselben Geräts. Ist das nicht eindeutig, lässt Wattrio den Eintrag lieber weg, als zu raten. Was das Energie-Dashboard nicht kennt (z. B. die PV-Prognose), ergänzt die bisherige Erkennung. Die Schalter *Batteriespeicher*, *Solarpanele*, *Dynamischer Stromtarif* und *E-Auto / Wallbox* werden passend gesetzt.

Wie gewohnt prüfst du danach Abschnitt für Abschnitt und speicherst.

### 🟡🟢 Einspeisung in den richtigen Farben

Bei Einspeisung flossen bisher blaue Kugeln zum Netz – blau steht aber für Strom *aus* dem Netz. Jetzt zeigen die Kugeln, was tatsächlich eingespeist wird:

- **Glas-Karte:** der Mix aus PV (gelb) und Akku (grün), genauso aufgeteilt wie die Kugeln zum Haus.
- **Klassische Karte:** die Farbe der größeren Quelle.

Beim Netzbezug bleibt alles blau wie bisher.

**English**

### ⚡ Start with the energy dashboard's sensors

If Home Assistant's energy dashboard is already set up, Wattrio no longer starts empty. The setup dialog now also asks: **"Take over the sensors of the energy dashboard"** (ticked by default). The question only appears if the energy dashboard has something about electricity.

Taken over:

- **Grid** – one signed sensor or separate sensors for import and export, including an inverted sign.
- **Solar** – every solar entry becomes a string (at most 4).
- **Batteries** – power (one sensor or separate charge / discharge), state of charge, capacity and name. The sign is converted to Wattrio's convention.
- **House consumption**, **electricity price** (e.g. Tibber) and **feed-in tariff** – a fixed amount is converted from €/kWh to ct/kWh.
- **Single devices** – as loads, with the name from the energy dashboard. The **wallbox** is recognised, shiftable devices (washing machine, dryer, dishwasher, pool, hot water, air conditioning …) go to the **controllable loads**, the rest to the **base load**. "Measured by" becomes "contained in", so nothing counts twice.

The energy dashboard works with energy (kWh), Wattrio shows power (W). If the energy dashboard knows its own power sensors (newer Home Assistant versions), Wattrio takes them directly. Otherwise it looks for the power sensor behind the counter – via helpers (Riemann sum, utility meter) or as the only power sensor of the same device. If that is ambiguous, Wattrio leaves the entry out rather than guess. What the energy dashboard does not know (e.g. the PV forecast) is filled in by the existing detection. The switches *battery*, *solar*, *dynamic tariff* and *electric car / wallbox* are set to match.

As usual, you then check and save section by section.

### 🟡🟢 Feed-in in the right colours

When feeding in, blue balls used to flow into the grid – but blue stands for power *from* the grid. Now the balls show what is actually fed in:

- **Glass card:** the mix of PV (yellow) and battery (green), split the same way as the balls to the house.
- **Classic card:** the colour of the larger source.

When importing from the grid everything stays blue as before.

## 0.7.10

**Deutsch**

- Die Suche, wo ein Sensor sonst verwendet wird (Dashboards, Energie-Dashboard, Helfer, Automationen …), dürfen nur Administratoren aufrufen – sie liest die Konfiguration anderer Integrationen. Genutzt wird sie ohnehin nur im Einstellungs-Editor, der Administratoren vorbehalten ist.

**English**

- The search for where else a sensor is used (dashboards, energy dashboard, helpers, automations …) is for administrators only – it reads other integrations' configuration. Only the settings editor uses it, and that is for administrators anyway.

## 0.7.9

**Deutsch**

- Die Seitenleiste bleibt, wie du sie eingerichtet hast: Wattrio schiebt seinen Eintrag bei der Einrichtung nicht mehr nach oben und holt ihn nicht zurück, wenn er ausgeblendet ist. Die Meldung nach der Einrichtung verlinkt die Wattrio-Seite.
- Einstellungen speichern und den Look umschalten dürfen nur Administratoren; anderen Benutzern zeigt die Wattrio-Seite kein Zahnrad.

**English**

- The sidebar stays as you arranged it: Wattrio no longer moves its entry to the top during setup, nor brings it back when it is hidden. The notification after the setup links to the Wattrio page.
- Only administrators can save the settings and switch the look; for other users the Wattrio page shows no gear.

## 0.7.8

**Deutsch**

- Glas-Karte ohne Auto: Der Netzmast ist wieder etwas kleiner (15 %), die Netz-Kachel wächst und schrumpft mit seiner Grundplatte.

**English**

- Glass card without a car: the grid pylon is a little smaller again (15 %); the grid tile follows its plate.

## 0.7.7

**Deutsch**

- Glas-Karte ohne Auto: Der Netzmast ist deutlich größer und steht mit der Netz-Kachel mittig im freien Bereich links, mit etwa gleichem Abstand zu Rand, PV-Box und Speicher.
- Die Netz-Kachel ist immer so breit wie die Grundplatte des Masts und sitzt direkt darunter.

**English**

- Glass card without a car: the grid pylon is much bigger and stands, together with the grid tile, in the middle of the free room on the left, with about the same distance to the edge, the PV box and the storage.
- The grid tile is always as wide as the pylon's plate and sits right below it.

## 0.7.6

**Deutsch**

- Verbraucher ohne eigenen Namen heißen auf der Karte und im Editor so wie in Home Assistant, aber ohne Wörter, die nur „Leistung“ bedeuten („Kühlschrank Leistung“ → „Kühlschrank“; „Ladeleistung“ bleibt). Der volle Name steht im Editor als Knopf zum Anklicken daneben.
- „Sensoren erkennen“ zeigt die möglichen Verbraucher nach Integration und Gerät sortiert, z. B. alle EcoFlow-Sensoren beieinander.
- Glas-Karte: Die Batterie-Züge fahren immer im Uhrzeigersinn um den Speicher-Kasten – ladende oben rechts herum, entladende unten links herum –, so kommen sie sich nicht entgegen.
- Glas-Karte: Ohne Auto ist der Netzmast etwas größer.
- Die Pfeile bei Bezug und Einspeisung zeigen die Richtung auf der Karte: → Bezug (vom Netz ins Haus), ← Einspeisung.
- Ist als Einspeisevergütung derselbe Sensor gewählt wie der Strompreis, nimmt die Karte die feste Einspeisevergütung, und der Editor warnt davor.

**English**

- Loads without an own name are called as in Home Assistant on the card and in the editor, but without words that only mean "power" ("Kühlschrank Leistung" → "Kühlschrank"; "Ladeleistung" stays). The full name is offered as a button next to it in the editor.
- "Sensoren erkennen" (detect sensors) lists the possible loads sorted by integration and device, e.g. all EcoFlow sensors together.
- Glass card: the battery trains always go clockwise round the storage box – charging ones over the top to the right, discharging ones along the bottom to the left – so they never meet.
- Glass card: without a car the grid pylon is a little bigger.
- The arrows at import and export show the direction on the card: → import (from the grid into the house), ← export.
- If the same sensor is chosen as feed-in tariff and as electricity price, the card uses the fixed feed-in tariff, and the editor warns about it.

## 0.7.5

**Deutsch**

- Wattrio-Seite ohne Kopfleiste: ein kleines gläsernes Zahnrad oben links in der Karte öffnet die Einstellungen (beim Darüberfahren steht „Einstellungen“), der Name „Wattrio“ steht dezent in Glasbuchstaben oben in der Karte. Dashboards bekommen keinen Schriftzug.
- In den Einstellungen oben rechts: „Speichern & schließen“ speichert noch Offenes und geht zurück zur Grafik.
- Glas-Karte: Auch die Batterie-Züge fahren außen um den Speicher-Kasten, wie an der PV-Box und am Haus.
- Mit ein bis drei Batterien steht der Speicher mittig unter dem Wechselrichter und die Batterien bekommen mehr Abstand; vier oder fünf bleiben, wie sie waren.

**English**

- Wattrio page without a header bar: a small glass gear in the card's top left corner opens the settings (hovering shows "Einstellungen"), the name "Wattrio" sits subtly in glass letters at the top of the card. Dashboards get no lettering.
- In the settings, top right: "Speichern & schließen" (save and close) saves what is still open and goes back to the graphic.
- Glass card: the battery trains ride round the outside of the storage box too, as at the PV box and the house.
- With one to three batteries the storage sits centred below the inverter and the batteries stand further apart; four or five stay as they were.

## 0.7.4

**Deutsch**

- Tageswerte: Die „heute“-Sensoren zählen immer seit Mitternacht und behalten ihre Zustandsklasse, also gibt es genau eine Langzeitstatistik. Die letzten 24 Stunden – sie enthalten „heute“ immer – hängen als Attribut `last_24h` am selben Sensor; die Karte zeigt je nach Einstellung das eine oder das andere. Damit entstehen beim Umstellen auf „rollierend 24 h“ keine Reparatur-Meldungen „Zustandsklasse entfernt“ mehr; bestehende verschwinden nach dem Update von selbst.
- Glas-Karte im 16:9-Format: Haus und Wechselrichter stehen nebeneinander, Speicher, Auto und Listen sind neu angeordnet. Wird der Inhalt höher, wird die Karte breiter statt höher; Akkus und Auto bekommen dabei mehr Platz.
- Die „PV gesamt“-Box liegt in der Ebene des Solarmoduls und ist so breit wie das Panel: links die gelieferten kWh, in der Mitte die Leistung, rechts der erwartete Rest.
- Leitungen neu geführt: Das Netzkabel hängt vom Mast in den untersten Anschluss des Wechselrichters, die Wallbox wird unten aus dem Wechselrichter versorgt, PV kommt seitlich aus der Box, ein höher stehendes Haus wird von oben angefahren. Keine Leitung kreuzt eine andere.
- Ruhigere Animation: Jeder Zug fährt seine Runde zu Ende; ändert sich die Leistung, fährt der neue Zug erst zur nächsten Runde los. Keine springenden Kugeln mehr, Tropfen und Blasen in den Akkus bleiben im Takt.
- Die Kugelzüge verteilen sich: Die linken PV-Stränge fahren unten um die PV-Box herum, die rechten oben; am Haus verlassen die Züge zu den oberen Listen den Kasten oben, die anderen unten.
- Neue Screenshots.

**English**

- Daily values: the "today" sensors always count since midnight and keep their state class, so there is exactly one set of long-term statistics. The last 24 hours – which always contain "today" – come along as the attribute `last_24h` on the same sensor; the card shows one or the other depending on the setting. Switching to "rolling 24 h" no longer raises "state class removed" repair issues; existing ones disappear by themselves after the update.
- Glass card in 16:9: house and inverter side by side, storage, car and lists rearranged. When the content gets taller, the card gets wider instead; batteries and car get more room.
- The "PV gesamt" box lies in the plane of the solar panel and is as wide as the panel: delivered kWh on the left, the power in the middle, the expected rest on the right.
- Lines rerouted: the grid cable hangs from the pylon into the inverter's lowest connector, the wallbox is fed from the inverter's bottom, PV leaves the box sideways, a house placed higher is fed from the top. No line crosses another.
- Calmer animation: every train finishes its round; when the power changes, the new train leaves at the next round. No more jumping balls; drops and bubbles in the batteries stay in step.
- The ball trains spread out: the left PV strings go round the bottom of the PV box, the right ones over its top; at the house, the trains for the upper lists leave the box at the top, the others at the bottom.
- New screenshots.

## 0.7.3

**Deutsch**

- Haus-Wert korrigiert: Seit 0.7.0 rechnet die Integration die Notstrom-Verbraucher schon aus dem Hausverbrauch heraus, die Karten zogen sie aber ein zweites Mal ab. Dadurch war „Haus“ zu niedrig und zeigte bei viel Notstrom-Last sogar 0. Jetzt zeigt „Haus“ den Wert der Integration, „Gesamt“ Haus plus Notstrom – auch bei den Tageswerten.
- Glas-Karte: Das Haus stellt für jeden Verbraucher einen eigenen Zug zusammen (große Kugeln vorn) und schickt die Züge nacheinander los, mit Platz für zwei Kugeln zwischen dem letzten Wagen und der nächsten Lok. Jeder Zug biegt als Ganzes zu seinem Verbraucher ab; die Kugeln verschiedener Verbraucher laufen nicht mehr durcheinander.
- Ändert sich ein Verbraucher, startet der ganze Zugverband der Liste neu am Haus; Kugeln, die schon unterwegs sind, fahren zu Ende.

**English**

- House value fixed: since 0.7.0 the integration already leaves the backup loads out of the house consumption, but the cards took them off a second time. "Haus" was too low and even showed 0 with a high backup load. Now "Haus" shows the integration's value and "Gesamt" the house plus backup loads – for today's energy as well.
- Glass card: the house makes up a train of its own for every load (big balls in front) and sends the trains one after another, with room for two balls between the last wagon and the next loco. Each train turns off to its load as a whole; the balls of different loads no longer run mixed up.
- When a load changes, the list's trains start anew at the house; balls already on their way ride on to the end.

## 0.7.2

**Deutsch**

- Glas-Karte: Verbraucher stehen wieder nach Tagesverbrauch sortiert, auch die laufenden. Die Reihenfolge bleibt ruhig, wenn Geräte an- und ausgehen, und die Züge kommen nicht durcheinander.
- Eingeklappte Listen zeigen wieder die größten Tagesverbraucher.

**English**

- Glass card: loads are sorted by today's energy again, running ones included. The order stays calm while devices switch on and off, and the trains no longer get mixed up.
- Folded lists show the biggest daily consumers again.

## 0.7.1

**Deutsch**

- Glas-Karte: Vom Haus zu den Verbrauchern fährt wieder ein Zug pro Hausausgang, schon passend zusammengestellt: Jede Kugel gehört einem Verbraucher und biegt an seiner Abzweigung ab, der Rest fährt weiter – in den Farben der Herkunft. Vorher fuhr ohne „Animation: Größe“ jeder Verbraucher einen eigenen Zug, die sich auf der gemeinsamen Leitung überlagerten.

**English**

- Glass card: from the house to the loads there is again one train per house exit, already made up to fit: every ball belongs to a load and turns off at its branch, the rest rides on – in the colours of the source. Before, without "Animation: size", every load ran its own train and they overlapped on the shared line.

## 0.7.0

**Deutsch**

- Hausverbrauch neu gerechnet: Was in Batterien geht, zählt nie zum Haus; was aus Batterien kommt, nur soweit es ins Haus geht – nicht, was ihre eigenen Notstrom-Steckdosen nehmen. Sind PV, Netz und alle Batterien gemessen, kommt das Haus aus dieser Bilanz statt aus einem gemessenen Hausverbrauch (der enthält Steckdosen-Speicher wie Zendure Hyper oder EcoFlow mit). Bei Batterien mit getrennten Sensoren zählen Laden und Entladen einzeln, auch bei Durchleitung.
- Notstrom-Verbraucher gehören nicht mehr zum Haus und mindern „nicht erfasst“ nicht mehr.
- Nur noch echte Leistungswerte (W, kW): Zählerstände in kWh oder Prozentwerte werden nicht mehr als Watt gelesen; die Einstellungen warnen davor.
- Glas-Karte: Das Haus schickt jedem Verbraucher wieder seinen eigenen Zug (in Herkunftsfarben) statt eines gemeinsamen Zugs bis zur Liste.
- Eingeklappte Listen zeigen die größten Verbraucher im Moment statt der größten Tagesverbraucher.

**English**

- House consumption recalculated: what goes into batteries never counts to the house; what comes out of them only as far as it goes into the house – not what their own backup sockets take. With PV, grid and all batteries measured, the house comes from this balance instead of a measured house consumption (which contains socket batteries like Zendure Hyper or EcoFlow). Batteries with separate sensors count charging and discharging separately, pass-through included.
- Backup loads are no longer part of the house and no longer reduce "nicht erfasst" (unmeasured).
- Only real power values (W, kW): meter readings in kWh or percentages are no longer read as watts; the settings warn about them.
- Glass card: the house sends every load its own train again (in source colours) instead of one shared train up to the list.
- Folded lists show the biggest consumers right now instead of the biggest daily consumers.

## 0.6.5

**Deutsch**

- Glas-Karte: Das Auto an der Wallbox wird nicht mehr unten abgeschnitten, wenn keine Batterie eingerichtet ist – die Karte wird so hoch wie nötig.
- Gekürzte Namen behalten eine Nummer am Ende („Speich… 3“ statt „Speicher…“), so lassen sich ähnlich benannte Batterien unterscheiden.
- Verbrauchernamen werden nicht mehr mitten im Wort getrennt („Wasserkoch / er“). Ein langes Wort bleibt eine kleinere Zeile, nur wenn nötig mit „…“.
- Glas-Karte: Die Namensspalte reicht näher an die Zahlen heran, mehr Namen passen in eine Zeile.
- Die Karten zeichnen sich nur noch neu, wenn sich einer ihrer eigenen Sensoren ändert – nicht mehr bei jeder Änderung irgendwo in Home Assistant. Spart Rechenleistung, besonders auf Wand-Tablets.

**English**

- Glass card: the car at the wallbox is no longer cut off at the bottom when no battery is set up – the card grows as tall as needed.
- Shortened names keep a number at their end ("Speich… 3" instead of "Speicher…"), so similarly named batteries can be told apart.
- Load names are no longer broken inside a word ("Wasserkoch / er"). A long word stays one smaller line, with "…" only if needed.
- Glass card: the name column reaches closer to the numbers, more names fit on one line.
- The cards only redraw when one of their own sensors changes – no longer on every change anywhere in Home Assistant. Saves CPU, especially on wall tablets.

## 0.6.4

**Deutsch**

- Glas-Karte: Kugeln und Tropfen in gedeckteren Farben – weniger gesättigt, etwas dunkler, schwächerer Leuchtschein und Glanzpunkt. Die Herkunftsfarben bleiben gut zu unterscheiden, es wirkt aber ruhiger.
- Preis am Netzmast etwas kräftiger (Glas und Klassik), weiterhin dezent.
- Neue Screenshots: Kühlschrank und Server / IT am Notstrom.

**English**

- Glass card: balls and blobs in more muted colours – less saturated, a little darker, softer glow and sheen. The source colours stay easy to tell apart, but it looks calmer.
- Price at the grid pylon a little stronger (glass and classic), still subtle.
- New screenshots: fridge and server / IT on backup power.

## 0.6.3

**Deutsch**

- Karten auf eigenen Dashboards laufen weiter, auch wenn die Integration entfernt und neu hinzugefügt wurde: Gibt es die gespeicherte Anlage nicht mehr, zeigt die Karte die erste vorhandene statt „Keine Wattrio-Instanz gefunden“.

**English**

- Cards on your own dashboards keep working even after the integration was removed and added again: if the saved system no longer exists, the card shows the first one instead of "Keine Wattrio-Instanz gefunden" (no instance found).

## 0.6.2

**Deutsch**

- Klassik-Karte: Der Preis am Netzmast ist jetzt wirklich farbig (blassrot beim Bezug, blassgrün beim Einspeisen) – in 0.6.1 blieb er grau.
- Klassik-Karte: Lange Gruppentitel wie „Notstrom – Speicher 4“ laufen nicht mehr in die Zahlen; sie werden gekürzt, der volle Name steht im Tooltip.
- Neue Screenshots mit fünf Batterien, Wallbox und zwei Notstrom-Boxen.

**English**

- Classic card: the price at the grid pylon is now really coloured (pale red while buying, pale green while selling) – in 0.6.1 it stayed grey.
- Classic card: long group titles such as "Notstrom – Speicher 4" no longer run into the numbers; they are shortened, the full name is in the tooltip.
- New screenshots with five batteries, a wallbox and two backup boxes.

## 0.6.1

**Deutsch**

- Die Box mit den Notstrom-Geräten heißt jetzt „Notstrom“ statt nach der Batterie; bei zwei Notstrom-Batterien „Notstrom – <Batterie>“.
- Speicher-Übersicht: zusätzlich die Leistung, die alle Batterien zusammen gerade aufnehmen (+) oder abgeben (−).
- Preis am Netzmast farbig und dezent: blassrot beim Bezug, blassgrün bei der Einspeisevergütung.
- Glas-Karte: Ändert sich die Leistung, springen die Kugeln nicht mehr – die laufenden fahren bis zur nächsten Station weiter, der neue Zug startet am Anfang der Leitung.
- Glas-Solarmodul passt sich der Zahl der Stränge an: 4 (oder 3) in Vierteln, 2 links und rechts, bei einem Strang stehen die Zahlen direkt auf dem Glas.

**English**

- The box with the backup loads is now called "Notstrom" (backup) instead of after the battery; with two backup batteries "Notstrom – <battery>".
- Storage overview: also the power all batteries together take in (+) or give out (−) right now.
- Price at the grid pylon in subtle colours: pale red while buying, pale green for the feed-in tariff.
- Glass card: when the power changes, the balls no longer jump – those on their way ride on to the next station, the new train starts at the beginning of the line.
- Glass solar panel follows the number of strings: 4 (or 3) in quarters, 2 left and right, with one string the numbers sit right on the glass.

## 0.6.0

**Deutsch**

- Klick auf ein Feld der Grafik, während die Einstellungen offen sind: der passende Abschnitt klappt auf, scrollt ins Bild und das Feld leuchtet kurz auf – PV-Strang, PV gesamt, Batterie, Netz, Wallbox, Hausverbrauch, jeder Verbraucher. Bei Verbrauchern steht der Cursor gleich im Namensfeld. Außerhalb der Einstellungen zeigt ein Klick wie bisher den Sensor.
- Photovoltaik: optional **PV-Gesamtleistung** – ein eigener Sensor (z. B. vom Wechselrichter) statt der Summe der Stränge. Er gilt für „PV gesamt“, die Energiebilanz und den PV-Ertrag heute; die Stränge bleiben einzeln auf dem Modul.
- Gefundene Verbraucher haben einen dritten Knopf **Jetzt nicht**: ausgeblendet bis zum nächsten *Sensoren erkennen*.

**English**

- Click a field of the graphic while the settings are open: the matching section opens, scrolls into view and the field lights up briefly – PV string, PV total, battery, grid, wallbox, house consumption, every load. For loads the cursor is already in the name field. Outside the settings a click shows the sensor as before.
- Solar: optional **PV-Gesamtleistung** (total PV power) – a sensor of its own (e.g. from the inverter) instead of the sum of the strings. It is used for "PV gesamt", the energy balance and today's PV yield; the strings stay on the panel one by one.
- Suggested loads get a third button **Jetzt nicht** (not now): hidden until the next *Sensoren erkennen*.

## 0.5.0

**Deutsch**

- *Sensoren erkennen* zeigt jetzt, wo ein Sensor in Home Assistant schon vorkommt – Energie-Dashboard, Dashboards, Helfer, Automationen, Skripte, Szenen, Gruppen – und wie er dort heißt (auch Aliasse für Sprachassistenten).
- Bei möglichen Verbrauchern stehen zusätzlich Entität, aktuelle Leistung, Raum und Gerät.
- Verbraucher können einen eigenen Namen bekommen: einen gefundenen anklicken oder selbst eintragen (Abschnitt *Verbraucher* → *Namen auf der Karte*). Er gilt für die Karte und die Tageswert-Sensoren; der Sensor selbst wird nicht umbenannt.

**English**

- *Detect sensors* now shows where else a sensor is used in Home Assistant – energy dashboard, dashboards, helpers, automations, scripts, scenes, groups – and what it is called there (voice assistant aliases included).
- Suggested loads also show the entity id, current power, area and device.
- Loads can have their own name: click one that was found or type it (section *Verbraucher* → *Namen auf der Karte*). It is used on the card and for the daily energy sensors; your sensor itself is not renamed.

## 0.4.6

**Deutsch**

- Glas-Karte: Die Kugeln zu den Verbrauchern zeigen jetzt immer ihre Herkunft – gelb PV, grün Batterie, blau Netz, so wie der Strom gerade ins Haus kommt – statt der Farbe der Gruppe.
- Glas-Karte: Eingerückte Geräte (z. B. Wasserkocher in Neubau) bekommen ihren eigenen Zug; der Zug des Elterngeräts zählt nur, was bei ihm selbst bleibt.

**English**

- Glass card: the balls to the loads now always show where the power comes from – yellow PV, green battery, blue grid, as it flows into the house right now – instead of the group colour.
- Glass card: contained loads (e.g. a kettle inside a sub-meter) get their own train; the parent's train counts only what stays with it.

## 0.4.5

**Deutsch**

- Glas-Karte: Auf der gemeinsamen Leitung vom Haus zu einer Verbraucher-Gruppe fährt jetzt ein zusammengefasster Zug für die ganze Gruppe – mit großen Kugeln je volle 1000 W. Erst an der Verteilung teilt er sich auf die einzelnen Geräte auf.

**English**

- Glass card: on the shared pipe from the house to a load group one combined train now runs for the whole group – with big balls per full 1000 W. It splits up into the single loads only at the bracket.

## 0.4.4

**Deutsch**

- Glas-Karte: Die mittlere Kugel der Züge (je volle 100 W) ist etwas größer.
- Glas-Karte: Die Box „Zusätzlich“ und ihre Leitungen sind klar blau statt lavendel.

**English**

- Glass card: the medium train balls (per full 100 W) are a bit bigger.
- Glass card: the "Zusätzlich" box and its pipes are clear blue instead of lavender.

## 0.4.3

**Deutsch**

- Ersteinrichtung auf einer Seite: Name und vier Ja/Nein-Schalter (Batterien, Solar, dynamischer Tarif, E-Auto). Wattrio übernimmt die gefundenen Sensoren, die Grafik läuft sofort.
- Danach führt die Wattrio-Seite durch die Einstellungen: Abschnitt für Abschnitt prüfen und **Speichern**, ✓, der nächste klappt auf.
- Einstellungen in zugeklappten Abschnitten mit *Ja / Nein* und eigenem **Sensoren erkennen**, das nur Passendes vorschlägt. Reihenfolge: Netz, Batteriespeicher, Photovoltaik, Dynamischer Stromtarif, E-Auto / Wallbox, Verbraucher.
- Notstrom direkt bei jeder Batterie („Hat diese Batterie Notstrom-Steckdosen?“). Der Strompreis steht unter „Dynamischer Stromtarif“.
- Glas ist Standard; Klassik wählst du unter Einstellungen → Allgemein.

**English**

- First setup on one page: name and four yes/no switches (batteries, solar, dynamic tariff, EV). Wattrio applies the sensors it finds, the graphic runs right away.
- Afterwards the Wattrio page guides through the settings: check each section, **Speichern** (save), ✓, the next one opens.
- Settings in collapsed sections with *yes / no* and their own sensor detection that only suggests matching sensors. Order: grid, batteries, solar, dynamic tariff, EV / wallbox, loads.
- Backup power right at each battery. The electricity price moved to "Dynamischer Stromtarif".
- Glass is the default; Klassik is chosen under settings → Allgemein.

## 0.4.2

**Deutsch**

- Einrichtung Thema für Thema: Netz und Haus, dann jeweils mit Ja/Nein Photovoltaik, Batteriespeicher, Notstrom, Wallbox / E-Auto und dynamischer Stromtarif. Jedes Thema zeigt nur die dazu passenden Sensoren; fehlende kann man direkt selbst wählen.
- Glas-Karte: Mit Auto beginnt die Batteriereihe immer rechts neben Auto und Wallbox (bei 5 Speichern etwas schmaler), statt in das Auto zu ragen.

**English**

- Setup topic by topic: grid and house, then yes/no for solar, batteries, backup power, wallbox / EV and dynamic tariff. Each topic shows only its matching sensors; missing ones can be picked right there.
- Glass card: with a car, the battery row always starts right of the car and wallbox (a bit narrower with 5 batteries) instead of running into the car.

## 0.4.1

**Deutsch**

- Erkennung viel strenger: keine nicht verfügbaren Sensoren, keine Helfer wie Standby, Hauslast oder Überschuss, Batterien nur mit Ladestand, PV-Stränge statt doppelter Wechselrichter-Summe. Dieselbe Batterie über eine zweite Integration wird als doppelt markiert.
- Einrichtung: alles Gefundene als Häkchenliste mit aktuellen Werten. Bei mehr als 5 Batterien kommt ein klarer Hinweis statt eines stillen Fehlers.
- Die Seite **Wattrio** zeigt die Karte jetzt selbst, sofort und ohne Neuladen, mit Umschalter Glas/Klassik und Knopf **Einstellungen**. Das automatische Dashboard aus 0.4.0 entfällt (es blieb bis zum Neuladen leer).
- Wattrio steht nach der Einrichtung ganz oben in der Seitenleiste.
- Ohne zugeordnete Sensoren entstehen keine Sensoren mehr. „Alle leeren Felder füllen“ übernimmt höchstens 5 Batterien.

Wer 0.4.0 eingerichtet hat: das Dashboard „Energiefluss“ löschen, die Integration entfernen und neu hinzufügen.

**English**

- Much stricter detection: no unavailable sensors, no helpers like standby, house load or surplus, batteries only with a state of charge, PV strings instead of a double-counted inverter total. The same battery seen through a second integration is marked as a duplicate.
- Setup: everything found as a checklist with current values. More than 5 batteries gives a clear message instead of a silent failure.
- The **Wattrio** page now shows the card itself, right away without reloading, with a Glas/Klassik switch and a **Einstellungen** (settings) button. The automatic dashboard of 0.4.0 is gone (it stayed empty until a reload).
- After setup Wattrio is at the top of the sidebar.
- No sensors are created while nothing is assigned. "Fill all empty fields" takes at most 5 batteries.

If you set up 0.4.0: delete the "Energiefluss" dashboard, remove the integration and add it again.

## 0.4.0

**Deutsch**

- Einrichtung ohne Anleitung: Nach dem Namen sucht Wattrio selbst die Sensoren und zeigt, was es gefunden hat. Danach wählst du *Glas*, *Klassik* oder *kein Dashboard*, und Wattrio legt ein Dashboard **Energiefluss** mit laufender Karte an.
- Nach der Einrichtung sagt eine Benachrichtigung, wo Dashboard, Einstellungen und Karten zu finden sind.
- Es entstehen nur noch Sensoren für das, was eingerichtet ist, statt einer langen Liste „nicht verfügbar“. Sensoren von entfernten Teilen werden aufgeräumt.

**English**

- Setup without reading a manual: after the name, Wattrio detects the sensors itself and shows what it found. Then pick *Glas*, *Klassik* or *no dashboard*, and Wattrio creates a dashboard **Energiefluss** with the card running.
- After setup, a notification says where the dashboard, the settings and the cards are.
- Sensors are only created for what is set up, no more long "unavailable" list. Sensors of removed parts are cleaned up.

## 0.3.3

**Deutsch**

- Die Integration bringt jetzt auch ein Logo mit (`logo.png`, `logo@2x.png`), wie die SmartFlow Preisampel.

**English**

- The integration now also ships a logo (`logo.png`, `logo@2x.png`).

## 0.3.2

**Deutsch**

- Icon der Integration wird mitgeliefert (für HACS und Home Assistant); erfüllt alle Prüfungen für die HACS-Standardliste.

**English**

- The integration ships its icon (for HACS and Home Assistant); passes all checks for the HACS default list.

## 0.3.1

**Deutsch**

- Neuer Name: **Wattrio Energiefluss** (Wattrio = Watt + Trio: PV, Akku, Netz). Karten heißen jetzt *Wattrio Energiefluss Glas* und *Wattrio Energiefluss Klassik*, die Seitenleiste *Wattrio*. Die technische Kennung `energiefluss` bleibt, bestehende Einrichtungen laufen unverändert weiter.

**English**

- New name: **Wattrio Energiefluss** (Wattrio = watt + trio: PV, battery, grid). The cards are now called *Wattrio Energiefluss Glas* and *Wattrio Energiefluss Klassik*, the sidebar page *Wattrio*. The technical id `energiefluss` stays, existing setups keep working unchanged.

## 0.3.0

**Deutsch**

- Haus-Box und Hausleitung zeigen das Hausnetz ohne die Notstrom-Geräte, die Akkus direkt versorgen; eine kleine „Gesamt“-Box über den Verbrauchern zeigt den vollen Verbrauch inkl. Notstrom.
- Akkus mit Notstrom-Abgang: Ihre Leitung zum Speicher zeigt nur den Rest über ihre Notstrom-Last; Notstrom wird über die Wirkleistung der Geräte abgezogen.
- Eingeklappte Listen: „+ N weitere“ zeigt die Summe der eingeklappten Verbraucher und bekommt ihren Zug.
- Züge fahren nach dem Abschalten eines Verbrauchers noch bis zum Ziel.
- Glas-Karte: größeres Glashaus, kleinere Netz-Kachel, Auto mit Werten am Sockel.
- Anleitung vollständig auf Deutsch und Englisch: Grundlast und Zusatzverbraucher, was die Integration selbst berechnet und wie man fehlende Sensoren als Helfer anlegt.
- Fällt ein eingetragener Hausverbrauch-Sensor aus, wird das Haus aus der Bilanz berechnet; der Tageswert am Haus zählt ohne Notstrom.

**English**

- House value and line show what the house net supplies, without the backup loads batteries feed directly; a small "Gesamt" box above the load groups shows the total consumption incl. backup loads.
- Batteries with backup loads: their line to the storage box shows only what goes beyond their own backup load; backup loads are subtracted by their own (active power) sensors.
- Folded load lists: the "+ N weitere" row shows the sum of the hidden loads and gets their train.
- Glass card: bigger glass house, placed higher.
- Trains finish their way when a load switches off.
- Glass card: smaller grid tile, car with its values on the plate.
- README fully in German and English: base load vs. additional loads, what the integration calculates itself, how to create missing sensors as helpers.
- If a configured house sensor has no value, the house is calculated from the balance; the house's daily value excludes backup loads.

## 0.2.0

**Deutsch**

- Akkus lassen sich als *entlädt nur über Notstrom* markieren (z. B. EcoFlow): Ihr Eingang zählt auf der Hausseite, ihr Ausgang versorgt nur die Notstrom-Geräte; Hausleitung und Herkunftsfarben richten sich danach.
- Glas-Karte: drei Kugelgrößen nach vollen Werten (1000 W / 100 W / 10 W, unter 10 W keine Kugel).
- Glas-Karte: PV-Strings auf einem Glas-Solarmodul, breiterer PV-Sammler, kleinere Netz-Kachel, schmaler Abstand zwischen den Verbrauchergruppen, ohne „heute“.
- Ein Klick auf einen Wert öffnet den zugehörigen Sensor.
- Logo und Icons für Home Assistant.

**English**

- Batteries can be marked *only via backup* (e.g. EcoFlow): their input counts on the house side, their output only feeds their backup loads; the house line and source colours follow.
- Glass card: three ball sizes counting full values (1000 W / 100 W / 10 W, nothing below 10 W).
- Glass card: PV strings on a glass solar panel, wider PV collector, smaller grid tile, small gap between load groups, no "heute" label.
- Click a value to open its sensor's dialog.
- Logo and Home Assistant brand icons.

## 0.1.0 – erste Version / first public version

**Deutsch**

- Integration: visuelle Einrichtung (Seitenleiste und Kartendialog) mit Sensor-Erkennung; PV-Strings, bis zu 5 Akkus, Netz mit Preis und Einspeisevergütung, Wallbox mit Ladestand; Verbraucher als Grundlast und Zusatzverbraucher, enthaltene Verbraucher zählen einmal, Notstrom für bis zu 2 Akkus; berechnet einen fehlenden Wert aus der Energiebilanz; eigene Sensoren für Summen, *nicht erfasst*, Überschuss und Tagesenergie.
- Karten: *Energiefluss* (klassisch) und *Energiefluss Glas* (2.5D-Glasoptik mit Kugelzügen, Herkunftsfarben, Quecksilbertropfen, Akkus und Auto mit Flüssigkeit, einklappbaren Listen, automatischer Leitungsführung).

**English**

**Integration**

- Visual setup (sidebar page and card dialog) with sensor detection.
- PV strings, up to 5 batteries (combined or separate charge / discharge sensors), grid (combined or separate import / export), price and feed-in tariff, wallbox with car state of charge.
- Loads as *Grundlast* and *Zusatzverbraucher*, contained loads counted once, backup outputs for up to 2 batteries.
- Calculates one missing value (house, grid, PV or one battery) from the energy balance.
- Own sensors for group totals, *not measured*, surplus, battery totals and daily energy (since midnight or rolling 24 h), kept across restarts.

**Cards**

- *Energiefluss*: classic flat look.
- *Energiefluss Glas*: 2.5D glass look with counted ball trains (big = 1000 W, small = 100 W), source colours (PV / battery / grid), mercury drops at junctions, liquid-filled batteries and car, foldable load lists, automatic line routing.
