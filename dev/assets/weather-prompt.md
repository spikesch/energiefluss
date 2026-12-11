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
