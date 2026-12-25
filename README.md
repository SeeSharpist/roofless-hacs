# Roofless

**A planetarium for Home Assistant.** Take the roof off your house and see tonight's sky, with a guided tour.

![The planetarium, ready to start tonight's tour](docs/tonight.webp)

- **A tour written for tonight.** It works out which planets, constellations, clusters and meteor showers are worth going outside for, puts them in a sensible order, and tells you where to look in words you can use in the dark: "south-east, about five fists above the horizon".
- **Fits what you have.** Pick eyes, binoculars or a telescope, a short or full tour, and when you want to start.
- **Any place, any night.** Search 130,000 towns, type a postal code (118 countries) or coordinates, or use your device's location or Home Assistant zones, then drag through the night or step to another date.
- **Point and look.** Let the sky follow your phone's compass, always face the way your window does, or open on the best part of tonight's sky.
- **A sky you can explore.** Drag, zoom, search and tap anything for its rise and set times. Eyepiece views show the Moon's phase, Saturn's rings and Jupiter's moons as they are that night.
- **Reads aloud** with any Home Assistant voice, or the browser's own.
- **Works offline.** Everything is calculated in your browser. The star catalogue, places and font come with it.
- **A dashboard card** and **automation events**, so the lights can dim when the tour starts.

![Jupiter on the tour, with a view of its moons](docs/jupiter.webp)

<img src="docs/phone.webp" alt="Orion on a phone" width="320">

## Install

Needs Home Assistant 2025.4.4 or newer.

### With HACS

1. In HACS, open the menu at the top right and choose **Custom repositories**.
2. Add `https://github.com/SeeSharpist/roofless-hacs` with the type **Integration**.
3. Find **Roofless**, download it, and restart Home Assistant.
4. Go to **Settings → Devices & services → Add integration** and choose **Roofless**.

### By hand

Copy `custom_components/roofless` into the `custom_components` folder of your Home Assistant configuration, restart, and add the integration as in step 4.

**Roofless** then appears in the sidebar. If it doesn't, reload the page.

## Options

Open the integration's settings to change these.

| Option | What it does |
|---|---|
| How dark your night sky is | City, suburb or countryside. Decides which faint things the tour offers. Each person can change it for themselves in the planetarium. |
| Which way to face first | The best part of the sky, north, east, south, west, or wherever the device's compass points. Each device can choose its own in the planetarium, under **What to show**. |
| Weather forecast | Says at the start of the tour whether it will be clear. Needs an hourly forecast. |
| Voice for the tour | A Home Assistant text-to-speech voice. Leave it empty to use the browser's. |
| Show in the sidebar | Turn off to use only the card. |

Your location and time zone come from Home Assistant.

## Dashboard card

![Cards for home and for Sydney](docs/card.webp)

Add **Roofless** from the card picker, or write it yourself:

```yaml
type: custom:roofless-card
```

Every setting is optional.

| Setting | What it does |
|---|---|
| `name` | Title on the card |
| `tour` | `true` to step through tonight's highlights by itself, good for a wall tablet |
| `facing` | `best`, `north`, `east`, `south`, `west`, `compass`, or degrees such as `225`. Otherwise as set in the integration. |
| `height` | Height in pixels |
| `latitude`, `longitude` | Show another place |
| `time_zone` | Time zone of that place, such as `Australia/Sydney`. Worked out from the coordinates if left out. |

Tapping the card opens the planetarium.

## Automations

The tour fires a `roofless_tour` event as it goes.

| Field | Value |
|---|---|
| `action` | `started`, `stop`, `finished` or `stopped` (ended early) |
| `stop` | What is being shown, such as `Saturn` |
| `index`, `total` | Position in the tour |

Dim the lights when a tour starts, and bring them back afterwards:

```yaml
automation:
  - alias: Lights down for the planetarium
    triggers:
      - trigger: event
        event_type: roofless_tour
        event_data:
          action: started
    actions:
      - action: scene.create
        data:
          scene_id: before_planetarium
          snapshot_entities: light.living_room
      - action: light.turn_on
        target:
          entity_id: light.living_room
        data:
          brightness_pct: 3
          color_name: red

  - alias: Lights back after the planetarium
    triggers:
      - trigger: event
        event_type: roofless_tour
        event_data:
          action: finished
      - trigger: event
        event_type: roofless_tour
        event_data:
          action: stopped
    actions:
      - action: scene.turn_on
        target:
          entity_id: scene.before_planetarium
```

## Good to know

- **Privacy.** The planetarium itself contacts no outside service and sends your location nowhere. A cloud text-to-speech voice, if you choose one, receives the text of the tour, which includes the name of the place.
- **Postal codes** are matched to the nearest town in the list. The UK, Canada, the Netherlands and Ireland publish only the first part of theirs, which is close enough for the sky. When several countries share a code, yours comes first; add a country or town to pick another, such as `48640 Spain`.
- **Use my location** needs Home Assistant to be opened over `https`, because browsers share location only with secure pages. The planetarium starts at your home either way.
- **By day** it opens on the coming night, set to nightfall. **Now** shows the sky as it is, Sun included; to see the stars behind the daylight, turn off **Daylight and glow** under **What to show**.
- **The compass** needs a phone or tablet that has one, and Home Assistant opened over `https`, because browsers share motion sensors only with secure pages. Without either, the sky opens on its best part. Phone compasses can be off by several degrees, more so near metal; moving the phone in a figure of eight helps. iPhones ask for permission first, so there a card follows the compass only once you have turned it on in the planetarium. A card with `tour: true` doesn't follow it.
- **The horizon is drawn, not surveyed.** It does not know about your trees, hills or neighbours.
- **English only** for now. Dates and times follow your Home Assistant profile.
- **Slow tablets.** If the picture is slow, the glass effect turns itself off. You can also switch it under **What to show**.
- **No comets, satellites or Space Station.** Their positions need fresh data from the internet.

## Development

The web app is TypeScript in `frontend/`, and the built files are committed, because HACS installs straight from the repository.

```sh
cd frontend
npm ci
npm run demo       # writes dist/demo.html, which runs without Home Assistant
npm run watch      # rebuilds into custom_components as you edit
npm run typecheck && npm test
npm run build      # before you commit
npm run data       # only to rebuild the star and place data; needs git and unzip
```

For the Python side, `pip install -r requirements_test.txt`, then `pytest` and `ruff check .`

The facts on the tour live in [`frontend/src/tour/content.ts`](frontend/src/tour/content.ts). Corrections are welcome.

## Licence

[MIT](LICENSE). The star and sky catalogues, astronomy library, place and postal code data, and font have licences of their own, listed in [NOTICE.md](custom_components/roofless/NOTICE.md).
