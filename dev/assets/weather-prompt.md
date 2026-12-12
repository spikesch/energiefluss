# Prompt für Nano Banana: Glas-Wetterfiguren

Anhängen als Referenzbilder:

1. `regen-nas/doku/symbole-quelle/breit.jpg` und `raster-a.jpg`: die Figuren der Regen-App (Formen, Charme)
2. `energiefluss/dev/assets/solar-source.jpg` und `inverter-source.jpg`: das Glasmaterial und der Hintergrund von Wattrio

Ergebnis als `dev/assets/weather-source.png` speichern, dann `python dev/weather_assets.py` und `npm run build` in `frontend`.

---

```
Turn the weather characters from the first reference images into a matching set of glass objects in exactly the material and lighting of the glass solar panel and the glass inverter from the other reference images.

MATERIAL: clear, slightly frosted glass / acrylic, 2.5D, seen in a gentle three-quarter view from slightly above. Thin bright rim highlights on every edge, soft refraction inside, a subtle inner glow in the object's own colour, light from the top left, crisp clean edges. Smooth glass surfaces – do NOT copy the fluffy cotton texture, the fur or the painted skin of the references; translate their shapes into glass. No black outlines, no cartoon paint, no text.

FACES: keep the friendly faces of the reference characters, but as part of the glass: softly engraved, frosted features inside the glass body (eyes, a small mouth), no rosy cheeks, no painted eyes. Rows 1 and 2 only – the small objects in row 3 have no faces.

COLOURS: sun = clear glass with a warm amber-yellow glow (#FFD43B); moon = pale icy blue-white glass with a cool glow; clouds = milky blue-white glass; rain cloud = darker blue-grey tinted glass; storm cloud = deep slate-blue tinted glass; raindrop = clear aqua glass; snowflake = icy white glass; hailstone = milky ice; lightning bolt = yellow glowing glass.

LAYOUT: one landscape image, 4:3, an invisible grid of exactly 4 columns and 3 rows. One object per cell, centred, filling about 65 % of its cell, with generous empty space around it. Nothing may cross into a neighbouring cell. No grid lines, no labels, no numbers.

Row 1: (1) the sun alone, round, with short rounded glass rays · (2) a crescent moon alone, opening to the right · (3) the sun peeking out top left behind a cloud in front · (4) the crescent moon top left behind a cloud in front
Row 2: (5) a single cloud · (6) a rain cloud, heavier and darker, with NOTHING falling from it · (7) a dark storm cloud, with NO lightning · (8) fog: three soft horizontal frosted glass bars, slightly offset, a faint cloud behind them
Row 3: (9) one single raindrop · (10) one single six-armed snowflake · (11) one single round hailstone · (12) one single lightning bolt – each drawn large in its cell

The clouds stay empty because rain, snow and lightning are animated separately later from the objects in row 3.

BACKGROUND: one perfectly flat, solid deep navy blue (#0B2E4F) over the whole image, exactly like behind the glass solar panel: no gradient, no vignette, no floor, no reflections, no cast shadows on the background. A soft glow around an object is fine as long as it stays inside its cell.
```

Variante ohne Gesichter: den Absatz `FACES:` ersetzen durch
`FACES: none – clean glass objects without faces.`

---

# Prompt für Nano Banana: Nachtfassungen

Sonne und leichte Bewölkung haben schon eine Nachtfigur (Mond, Mond mit Wolke). Dieser Prompt macht die Nachtfassungen der übrigen sechs Wolkenfiguren.

Anhängen als Referenzbilder:

1. `energiefluss/dev/assets/weather-source.jpg`: der fertige Glas-Satz (Material, Gesichter, Mond)
2. `energiefluss/dev/assets/weather-source-2.jpg` und `weather-ice.jpg`: Nebel und Hagelwolke

Ergebnis als `dev/assets/weather-night.jpg` speichern, dann in `dev/weather_assets.py` eintragen: `("weather-night", 3, 2, ["cloudNight", "rainCloudNight", "stormCloudNight", "windCloudNight", "fogNight", "iceCloudNight"])`.

```
Make night versions of six glass weather figures from the first reference image, in exactly the same glass material, lighting, faces and style – the same set, just at night.

WHAT CHANGES AT NIGHT: each figure is the same cloud as in the references, and a small crescent moon (the pale icy blue-white glass moon from the references, opening to the right) peeks out top left from behind the cloud – the cloud stays in front and covers part of the moon. Two or three tiny four-pointed glass star sparkles float near the moon. The clouds take on a cooler, moonlit tint: a touch more blue, slightly dimmer, with a faint silvery rim light from the moon instead of warm daylight. The faces look calm and a little sleepy (half-closed eyes), softly engraved in the glass like in the references.

MATERIAL: clear, slightly frosted glass / acrylic, 2.5D, gentle three-quarter view from slightly above. Thin bright rim highlights, soft refraction inside, a subtle inner glow in the object's own colour, crisp clean edges. Smooth glass, no fluffy texture, no black outlines, no cartoon paint, no text.

LAYOUT: one landscape image, 4:3, an invisible grid of exactly 3 columns and 2 rows. One figure per cell, centred, filling about 65 % of its cell, with generous empty space around it. Moon and stars belong to their figure and stay inside its cell. Nothing may cross into a neighbouring cell. No grid lines, no labels, no numbers.

Row 1: (1) the single milky blue-white cloud · (2) the heavier, darker blue-grey rain cloud, with NOTHING falling from it · (3) the deep slate-blue storm cloud, with NO lightning
Row 2: (4) the wind cloud with its glass wind swirls, as in the reference · (5) fog: the three soft horizontal frosted glass bars in front of a faint cloud, the moon dim and hazy behind them · (6) the icy hail cloud, with NOTHING falling from it

The clouds stay empty because rain, snow, hail and lightning are animated separately.

BACKGROUND: one perfectly flat, solid deep navy blue (#0B2E4F) over the whole image, exactly like in the references: no gradient, no vignette, no floor, no reflections, no cast shadows on the background. A soft glow around a figure is fine as long as it stays inside its cell.
```

Variante ohne Mond (nur Nachtstimmung): den Absatz `WHAT CHANGES AT NIGHT:` ohne den Satz über den Mond verwenden und „near the moon“ durch „above the cloud“ ersetzen.
