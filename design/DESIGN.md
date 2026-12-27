# Design reference

`prototype.html` works in any browser without a server. Use it for behaviour. The PNG files show the four main states at 1280 x 854.

It is a reference, not a code base. Do not copy its rendering code into the app.

## Colours

| Use | Value |
| --- | --- |
| Text | `#2b1026` |
| Primary, selected, side bar | `#4a1a40` |
| Main action (Nová rezervace, Uložit, Hotovo) | `#c2410c` |
| Panel background | `#f8ecf2` |
| Quiet text | `#6a4a62` |
| Lines | `#dccbd6` |
| Free space, dashed border | `#b795ab` |
| Cancel | `#a11a1a` |
| Lehátko 1, header and booking | `#e8b4cf`, `#f3d3e2` |
| Lehátko 2, header and booking | `#c5b6ea`, `#ded4f5` |
| Solárium, header and booking | `#ffc37a`, `#ffe0b8` |
| Notice background | `#ffd9a8` |

Colour is never the only signal. Every column has its name on top.

## Type and size

- Atkinson Hyperlegible Next, shipped with the app so it works offline. Check that ě š č ř ž ý á í é ú ů ď ť ň render.
- Booking text at least 18 px, nothing under 16 px, day title 32 px.
- Buttons at least 44 px high, main actions 68 to 84 px. The one exception is booked solarium slots in the calendar.
- No hover-only behaviour, no swipe gestures, no drag and drop.

## Layout at 1280 x 854

- Side bar 112 px, calendar flexible, right panel 384 px.
- Calendar rows scale to the available height so that 7:00 to 19:00 always fits.
- The real usable size on the tablet is not known yet. Browser bars take some of it.

## Czech wording

- Dates: `Úterý 12. ledna`. Times: `9:00`, with no leading zero. Ranges: `9:00 až 10:00`.
- Plurals: `1 klient`, `2 klienti`, `5 klientů`, and `volno` for zero. Use `Intl.PluralRules('cs')`.
- She is addressed formally (vykání).
- The exact labels are in the prototype. Copy them from there.
