# The Heat Within: presentation website

An animated, interactive presentation for the BBA Semester I *Environmental Education and UN SDGs* group project: **urban heat exposure, land-cover change and climate vulnerability in Ahmedabad**.

It follows the college brief: 10 slides, one for each required point, plus a references appendix. It's built for an 8-minute talk with 2 minutes of questions.

| # | Slide | What's interactive |
|---|-------|--------------------|
| 1 | Title & problem statement | Animated sunrise and thermometer; press → to reveal the problem statement |
| 2 | Local context & evidence | 4 tabs: IMD climate chart, land-cover change, day vs night heat island, traffic-police WBGT |
| 3 | Course concepts | "Same heat, different risk" persona switcher |
| 4 | SDG mapping & targets | Click a goal to see its targets and links |
| 5 | Environmental, social & economic links | Clickable Venn diagram and symptoms chart |
| 6 | Systems map | Hover the boxes; press "Trace the pathway" |
| 7 | Transformation blueprint | Filter the five actions by SDG |
| 8 | Stakeholders & implementation | Animated 12-month timeline; click a stage |
| 9 | Outcomes & indicators | Animated target rings |
| 10 | Challenges, trade-offs & conclusion | Press → for the "Questions?" screen |
| A | References | Sources and AI acknowledgement |

## How to present

1. Open `index.html` in Chrome or Edge. Double-clicking it works: it runs **offline** with no internet needed.
2. Press **F** for fullscreen.
3. Move with **→ / Space / Page Down**. Presentation clickers work too.

| Key | Action |
|-----|--------|
| → Space PgDn | Next step or slide |
| ← PgUp | Back |
| 1–9, 0 | Jump to slide 1–10 |
| F | Fullscreen |
| N | Speaker notes (only you should see them, so don't press it while the screen is shared) |
| T | 8-minute timer: turns amber at 7:00 and red at 8:00; click it to reset |
| ? | All shortcuts |

To bring the presentation on a USB stick, copy the whole folder (`index.html`, `css/`, `js/`, `assets/`), not just `index.html`.

## Before presenting

- **Group number:** in `index.html`, search for `[No.]` and replace it with your group number.
- **Hardware check:** test on the classroom computer and projector beforehand.
- **PowerPoint copy:** the brief asks for a PPT submitted as a soft copy (`BBA_GroupNumber_SDGTransformation_PPT`), so keep a PPT or PDF version as well.

## Files

```
index.html   all slide content and speaker notes
css/         styles
js/deck.js   navigation, timer, notes
js/charts.js charts (every number is labelled with its source)
js/interact.js  SDG map, Venn, systems map, timeline
assets/      two map figures reproduced from the cited studies
```
