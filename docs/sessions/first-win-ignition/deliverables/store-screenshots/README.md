# A1 — Store first-impression "D2" screenshots

Source assets for the A1 experiment in [STORE_FIRST_IMPRESSION_BRIEF.md](../STORE_FIRST_IMPRESSION_BRIEF.md):
a new **first** phone screenshot that leads with independence, not features.

Concept **D2** = the Tasks screen (checked morning routine) + a dark-violet band
with the locked, Gemini-passed copy.

## Files
| File | What |
|------|------|
| `D2-independence-en.png` | EN, 1080×1920. Base: `v25/EN/screenshots/03-whole-routine.png` (kid tabs dropped). |
| `D2-independence-he.png` | HE twin, 1080×1920, RTL. Base: `v25/he-raw/05-parent-tasks.png` (kid tabs dropped). |
| `render-d2.ps1` | GDI+ renderer for the EN image. |
| `render-d2-he.ps1` | GDI+ renderer for the HE image (reads Hebrew from `he-copy.txt` as UTF-8 to dodge PS 5.1 encoding). |
| `he-copy.txt` | HE strings: headline / subline / trust / header. |

## Locked copy
**EN** — *They run their own routine.* / *Shared wins that build real independence — until they've got it on their own.* / `Free · no card · no ads`

**HE** — *השגרה בידיים שלהם.* / *הצלחות משותפות שבונות עצמאות — עד שהם מצליחים בעצמם.* / `חינם · בלי כרטיס אשראי · בלי פרסומות`

## Where they went (2026-12-26)
Both uploaded to the Play Console **default store listing as drafts** (nothing published):
- **en-US** — added to phone screenshots (now 6).
- **iw-IL** — replaced `tasks.png-03` (English-UI) so it stayed at 8/8.

Each was appended last; moving to position #1 is a manual drag in the Console
(Play's live drag-and-drop isn't reachable by browser automation). Production
publish is Adi's call.
