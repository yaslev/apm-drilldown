# Prototype vs live Coralogix, component by component

Measured 16 Dec 2026, dark theme, computed styles only (no account data).
Live sources: new APM page, Explore, Alerts, Infrastructure Explorer and its resource drawer. Legacy APM left out (it was redesigned).
Format: font size / line height / weight · height · padding · radius · border · background · text colour.

✅ same · ⚠️ small difference · ❌ different · — no live equivalent found

## Page frame

| Component | Live | Prototype | |
|---|---|---|---|
| Page title | 20/30/600 | 20/30/600 | ✅ |
| Health tag (header) | chip 20h, 2 8, r6, 400 | chip 20h, 0 8, r6, 400 | ✅ |
| Header select ("Environments") | inline select: 24h, transparent, 12/600, grey text `#b4bcc2`, r4, gap 2 | 24h, grey chip fill `#b4bcc233`, white text, r6, gap 6 | ❌ |
| Header icon buttons | 24×24, r4, grey `#b4bcc2` | same | ✅ |
| Time picker | 32h, 0 8, r6, 1px `#282e33`, bg `#1b2125` | 32h, 0 4, r6, same border and bg | ⚠️ padding |
| Side nav item | 34h, 12/600, 1px left line, grey; active white | same | ✅ |
| Section | r6, 1px `#282e33`, bg `#21272c` | same | ✅ |
| Section header and title | 48h, 14/21/600 | 48h, 14/21/600 | ✅ |
| Inner panel | 16 padding, r8, bg `#171d21` | same | ✅ |
| Panel sub-title ("Live Status") | 12/600, plus 11/16 grey note beside it | 12/**700**, no note | ⚠️ weight |

## Cards and charts

| Component | Live | Prototype | |
|---|---|---|---|
| Chart card | r4, 1px `#282e33`, bg `#21272c` | same | ✅ |
| Card header bar | 32h, 4 12, bg `#1b2125` | same | ✅ |
| Card title | 12/600 | 12/**700** (`.title`) | ⚠️ weight |
| Card header icons | 18px, grey | 14–16px, green when "accent" | ❌ |
| Legend item | 12/**400**, grey | 12/**600**, grey | ❌ |
| Legend swatch | 11×11, r2 | 10×10, r2 | ⚠️ |
| "Select all" checkbox | 11×11, r2 | 11×11 | ✅ |
| Axis labels | **12px**, `#b4bcc2` | **11px**, secondary | ⚠️ |
| Crosshair | `#54d792`, **2px** | `#54d792`, **1px** | ⚠️ |
| Progress bar | 4h, r2, track `#282e33` | same | ✅ |
| Metric tile | 32h, padding **8**, r4, border, gap 16 | 32h, padding **0 4 0 8**, gap 16 | ⚠️ |

## Controls

| Component | Live | Prototype | |
|---|---|---|---|
| Primary button | 32h, 2 8, r6, `#00bc71`, 12/600 | 32h, 0 8, r6, `#00bc71` | ✅ |
| Link button ("Select All") | green `#54d792`, 12/600 | same | ✅ |
| Toolbar action ("Columns") | **ghost**: 32h, 2 8, r6, no fill, **grey** text | "Manage columns" is a **green link** | ❌ |
| Icon button | 24×24, r4 | same | ✅ |
| Search field | 32h, r6, 1px `#282e33`, bg `#1b2125` | same | ✅ |
| Segmented (Table / Map) | 26h, 2 4, r4; selected = card fill, border, white text | same | ✅ |
| Switch | 30×18 pill, 14px knob, on `#00bc71` | same | ✅ |
| Menu | r8, 4 padding; items 32h, 7 8, r6, 12/400, gap 8, 18px icons | same, icons 14px | ⚠️ icons |
| Dialog | r8, 1px border, 24 body padding | same | ✅ |

## Tags and chips

| Component | Live | Prototype | |
|---|---|---|---|
| Status / health chip | 20h, 2 8, r6, 400, tinted | same | ✅ |
| Count badge | 20h, 0 6, r4, 400, grey | same | ✅ |
| Query row ("Grouped by") | 32h, 2 8 2 12, r6, border, no fill | same | ✅ |
| Query chip | 20h, r6, grey fill, 400 | same | ✅ |
| Method tag (Post / Get + path) | — | | — |

## Tables

| Component | Live | Prototype | |
|---|---|---|---|
| Header cell | 32h, 0 8, **13/700**, grey | 32h, 0 8, **12/600**, grey | ⚠️ |
| Row | 44h, bottom border `#282e33` | 44h, same | ✅ |
| Cell | 0 8, text 12/400 | same | ✅ |
| Table toolbar | 48h, 8 padding, page bg | 49h, 8 12 | ✅ |
| Pagination | not measured | | — |

## No live equivalent found

Health timeline, context map, flame graph, deploy marker, big number, method tag, chart tooltip and loading skeleton.
On the skeleton, live uses `#22282d` and the prototype uses `#282e33`.
