# pkg/child-first-contact — Spec Sync

> רשימת canonical docs שהחבילה משנה, ממופה לפאזה. CC מעדכן כל doc כחלק מ-exit deliverable של הפאזה, מאומת בסקירת ה-diff.

## Docs שנוגעים בהם

| Doc | פאזה(ות) | אופי השינוי |
|---|---|---|
| `docs/BUFF_GAP_ANALYSIS.md` | C1 | הצעה בלבד ל-Adi (לא עדכון חד-צדדי): לסגור את פער "הילד לא בוחר כלום ב-first contact". |
| `docs/INTEGRATION_LEARNINGS.md` | C1–C3 | IN entry per הפתעה (צומת next-day-handoff hydration, flag per-child, degrade של pickFirstMission). |
| `docs/sessions/child-first-contact/STATUS.md` | C1–C3 | שורה per chunk. |
| `docs/sessions/child-first-contact/TESTS.md` | C1–C3 | מטריצת בדיקות (degrade, flag per-child עם 2 ילדים, ילד-לבד ללא dead-end, RTL, parity web, Values re-check). |
| `src/lib/onboardingFunnel.ts` (`OnboardingEventType`) | C3 | הוספת אירועי co-design (free text, בלי schema). |
| `scripts/child-first-contact-funnel.sql` | C3 | SQL גזירה ל-payoff. |

> `BUFF_VALUES.md`, `BUFF_DECISIONS_LOG.md`, `BUFF_GAP_ANALYSIS.md` = מסמכי Adi; רק הצעה, לא עדכון חד-צדדי.

## Out of Scope
- רעיון D (הצעת-פרס מאת הילד), רעיון C (בורר skin ב-first contact) — חבילות עתידיות.
- Vibe Check / energy check-in — reuse קיים, לא בחבילה.
- schema של profiles — לא נוגעים (flag ב-AsyncStorage; החלטה §7.1).
