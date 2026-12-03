# ספק — pkg/child-first-contact (P2: רגע ה-Co-Design הראשון של הילד) — v2

> **מצב:** Plan Mode — תכנון בלבד. אין קוד/schema/deps עד `approved, proceed`.
> **v2 (2026-12-02):** מקפל את ה-GO-WITH-CHANGES מ-4 הריוויוז (`REVIEW.md`, כולל סבב 2). שתי החלטות המפתח נסגרו (§7).
> **מקור:** `docs/sessions/child-onboarding-ideas/IDEAS.md` P2 (§134–135, §146), אחרי ש-next-day-handoff (P1) עלה (#526/#528).
> **קאנוני:** גרסת האנגלית `SPEC.md` היא הקאנונית במקרה סתירה; שתיהן ב-v2. · **כותב:** CC
> **כיוון הקופי אושר** (Gemini + Adi, 2026-12-03 — ראה §7.1 ב-`SPEC.md`); ליטוש מחרוזות סופי ב-implementation. מזהים טכניים באנגלית כמו בקוד.

---

## 0. מה השתנה מ-v1 (אחרי הריוויו)

1. **הבחירה: עוגן + קונסקוונס, לא תצוגתית-ריקה.** ברירת-מחדל אחת כבר מסומנת ("זה הראשון") + אפשרות להחליף; המשימה שנבחרה הופכת לכרטיס-ה"עכשיו" היחיד המודגש. ephemeral (בלי כתיבה ל-DB), אבל הקונסקוונס נראה. *(פרודקט P-1/P-2 + הורה-ADHD)*
2. **"הכי טוב עם הורה, עובד גם בלי".** שורת coaching רכה פונה-להורה ברגע הראשון (רעיון F נכנס פנימה ל-C1), הילד הוא שבוחר, **בלי gate חוסם** — ילד לבד משלים בלי להיתקע. *(סבב 2 — החלטה #2 נסגרה)*
3. **ה-flag: per-childId + mark-on-shown + source-of-truth** (לא per-family, לא תלוי באירוע). *(QA Q-1/Q-2/Q-4)*
4. **רכיב `FirstContactGate` נפרד + helper `useFirstContactSeen(childId)`** — לא להטמיע ב-dashboard. *(ארכיטקט A-1/A-2)*
5. **מטריצת degrade ל-`pickFirstMission`** (0/1/כולן-בלי-time) → TESTS. *(QA Q-5)*

---

## 0.5 Capability Check (יכולות וצווארי-בקבוק)

| # | מה | כאן |
|---|---|---|
| 1 | **מה CC עושה** | כותב את כל הקוד (רכיבי RN, פונקציית הדירוג, ה-gate, אירועים), migrations אם יש (אין כאן), git ops, Hat-1 (jest/tsc/i18n) + Hat-3 (emulator adb). |
| 2 | **מה Adi חייבת** | `approved, proceed` per chunk; Hat-4 הרצה חיה מאחורי auth (child first-open → רגע) באנדרואיד + ווב; אישור קופי סופי; merge ל-PR. |
| 3 | **צוואר הבקבוק** | first contact מאחורי auth — web preview / emulator לא מגיעים ל-session ילד אמיתי במלואו, אז קצה-לקצה חי ב-Hat-4 (Adi). קופי תלוי humanizer + Gemini + Adi. |
| 4 | **תלויות / deps** | אין deps חדשים. אין schema. reuse ל-`pickFirstMission`, `band`, `NextTaskCard`, `BuddyNameModal`, `child_first_open`, AsyncStorage. חדש: `rankMissionsByProximity`, `FirstContactGate`, `useFirstContactSeen`. |

---

## 1. הבעיה

next-day-handoff (P1, עלה) כבר *מביא* את הילד למסך הראשון. אבל מה שהוא פוגש שם זו ההגדרה הגמורה של ההורה — ההורה בחר מטרה, אתגרים, מוטיבטורים, פרס, skin ושם buddy. הילד **לא בוחר כלום** ברגע שבו נוצרת הבעלות. מול הנתונים (IDEAS §28): הסימן למשפחות שנדלקות הוא **פעולת-ילד ראשונה תוך ~48 שעות** (`project_kid_own_login_ignition`). הרגע הראשון היום לא נותן לילד שום דבר *לעשות*.

**מה שכבר קיים (reuse, לא greenfield):** `band === 'junior'` כבר מזין כרטיס-משימה יחיד (`ChildDashboardScreen.tsx:339`); `child_first_open` + `first_task_complete` כבר נרשמים (`firstWinTelemetry.ts`); `BuddyNameModal(visible,name,onSave,onCancel)` קיים; `PresenceAnswer` שומר `'said_no'` ל-P2 (`onboardingFunnel.ts:125`); `useWelcomeBack` מדגים תבנית flag ב-AsyncStorage.

---

## 2. התכנון — רגע co-design ראשון אחד

**טריגר:** הנחיתה הראשונה של הילד על ה-dashboard שלו (משטח-ילד בלבד — `isChildPreview` או מכשיר-ילד), שמור מאחורי flag **per-childId** "first-contact seen". נורה **פעם אחת**, **מסומן ב-render הראשון** (mark-on-shown), ניתן **לדילוג** מלא, לעולם לא חוסם.

**המשטח:** overlay קליל בנושא-ילד (Mint/Gamer, **לא** `PARENT_THEME`), מעל ה-dashboard, ב-theme context שלו. מסך אחד, קול body-double, דילוג בלחיצה אחת.

**תוכן, לפי הסדר:**

1. **שורת coaching רכה פונה-להורה** *(רעיון F — "הכי טוב עם הורה, עובד גם בלי")*
   שורה אחת, ניתנת-לסגירה, פונה להורה: *"שבו רגע ליד {שם} ותנו *לו* ללחוץ על הראשון."* מזכירה את מודל הכלי-המשפחתי בדיוק ב-handoff. **בלי presence-gate** — זו הזמנה, לא תנאי. אם ההורה לא שם, הילד ממשיך לבד.

2. **הבחירה האמיתית — "במה מתחילים?"** *(המהלך הנושא)*
   ברירת-מחדל אחת **כבר מסומנת** (הקרוב-עכשיו, דרך `pickFirstMission`) + אפשרות אחת-שתיים "אולי זה במקום?". בחירה מתוך עוגן — לא מדף ריק (נגד analysis paralysis). **הילד** לוחץ (גם אם ההורה מלווה). המשימה שנבחרה הופכת לכרטיס-ה"עכשיו" **היחיד המודגש** — קונסקוונס נראה. ephemeral: בלי כתיבה ל-DB, מתאפס ב-reload (מקובל לרגע חד-פעמי).

3. **מסגור focus יחיד** *(רעיון E — כבר בנוי ל-juniors)*
   מובילים עם הכרטיס שנבחר; השאר מתחת. juniors → `NextTaskCard` הקיים; teens → *מסגור* כרטיס-אחד ברגע הראשון בלבד, בלי הסתרת-תוכן קשיחה (IDEAS §141).

4. **רגע ה-buddy — מוגבל-גיל, אופציונלי** *(הורד בדרגה)*
   **junior בלבד (≈6–11):** ה-buddy מנופף ומציע שם בלחיצה אחת מ-3 הצעות (`BuddyNameModal` או chips). **teens לא רואים.** תמיד ניתן לדילוג; לעולם לא חוסם את הבחירה. אופציונלי: שורת buddy אחת body-double (רעיון G) — נוכחות, לא נודניק.

**מחוץ ל-scope** (נדחה, IDEAS §94): הצעת-פרס מאת הילד (רעיון D — חבילה משלה); בורר skin ברגע הראשון (רעיון C); energy check-in — reuse ל-Vibe Check הקיים, לא לבנות.

---

## 3. Chunks (כל אחד עצמאי, נקי-parity, הפיך)

| Chunk | מה | שימוש חוזר | מאמץ |
|---|---|---|---|
| **C1 — `FirstContactGate` + שורת coaching + בחירה-עם-עוגן + focus יחיד** | רכיב-אח שקורא את ה-flag ואת משטח-הילד; שורת coaching רכה פונה-להורה; בחירת 2-אפשרויות עם ברירת-מחדל מסומנת → מדגיש משימה יחידה (ephemeral); helper `useFirstContactSeen(childId)` (mark-on-shown). | `pickFirstMission`, `band`, `NextTaskCard`, תבנית `useWelcomeBack`, `child_first_open`, `ThemeContext` | M |
| **C2 — רגע ה-buddy מוגבל-גיל** | intro ל-buddy ל-junior בלבד + שם בלחיצה אחת; מושתק ל-teen; ניתן לדילוג; שורת ברכה אחת אופציונלית (G). | `BuddyNameModal`, `PetDisplay`, `buddy_relationship` | S–M |
| **C3 — מדידת co-design** | אירועי co-design בלבד; reuse `child_first_open`/`first_task_complete` ל-payoff; SQL לגזירה. | `logOnboardingEvent`, `firstWinTelemetry` | S |

סדר: **C1 → C3 → C2** (בונים את הבחירה, מודדים, ואז ליטוש buddy).

---

## 4. Platform parity (Android + Web PWA)

- רכיבי RN + theme context + AsyncStorage — **זהה בשתי הפלטפורמות, בלי native API.**
- ה-flag ב-AsyncStorage **per-childId** (לא per-family!), device-local: נכון ל-65% מכשיר-משותף. **מגבלה:** ילד שפותח ראשון במכשיר אחר לא ישא את ה-flag — מקובל ל-v1 (§7, החלטה 1 נסגרה: AsyncStorage).
- לאמת בשתי הפלטפורמות (Hat-3 + `npm run web`); first-contact מאחורי auth = Hat-4.
- **צומת עם next-day-handoff:** ה-`reset` ל-View-as-Child → dashboard נטען → `child_first_open` → overlay. סינרגיה טובה; לוודא שה-reset מתייצב לפני שה-gate קורא את ה-flag (אותו שיקול hydration כמו ב-bridge).

---

## 5. Values Check (9/9 — חזק יותר מ-v1)

**Pillar 1:** (1) רוצה גם בלי תגמול? **כן.** (2) פרס שהילד בחר? **כן — כל המהלך בחירת הילד.** (3) "אני רוצה" לא "אני חייב"? **"אני רוצה" — בחירה, ניתן לדילוג.**
**Pillar 2:** (1) ניסוח משפיל? **לא — body-double.** (2) כשל→empathy? **כן — דילוג אזרח-ראשון, כלום לא אובד.** (3) buddy סובל/כועס? **לא — נוכחות בלבד.**
**Pillar 3:** (1) מסוגל יותר בלי האפליקציה? **כן — תרגול הבחירה הוא המיומנות.** (2) לילד קול? **כן — זו כל הנקודה.** (3) בעוד 6 חודשים עשה את עבודתו? **כן — פעם-אחת-per-child; זורע הרגל ומתפנה.**

**פסק: 9/9.** ה-coaching-line מחזק את Pillar 3 (scaffold שדועך, לא תלות). יאומת מול ההתנהגות הממומשת ב-exit.

**אילוצים:** ❌ אין kid-login; ✅ כלי-משפחתי (coaching-line מגלם זאת, בלי לחייב); ✅ microcopy body-double; ✅ English-first, קופי טיוטה.

---

## 6. מדידה (C3)

**reuse (כבר נרשם):** `child_first_open`, `first_task_complete` (source לא-seed).
**הוספה (co-design, לא משאיר עקבה אחרת):** `start_choice_shown`/`start_choice_made` (`variant`=אפשרות/`skipped`); `buddy_intro_shown`/`buddy_named` (junior; `method`=`suggested|custom|skipped`).
**נגזר:** `scripts/child-first-contact-funnel.sql` מתאם `start_choice_made` עם פעולת-הילד שאחריה. נפח זעיר → קריאה איכותית. **success metric מוגדר מראש** (פרודקט P-3): `first_task_complete` תוך 48 שעות לילדים שראו את הרגע מול baseline היסטורי.
**אין schema** (`onboarding_events.event_type` free text → union בצד לקוח בלבד).

---

## 7. החלטות

**נסגרו (אחרי הריוויו):**
1. ✅ **אחסון flag = AsyncStorage** ל-v1 (per-childId, בלי migration, מכסה 65%); פער cross-device מתועד, שדרוג לעמודה רק אם הנתונים ידרשו.
2. ✅ **בחירה-עם-עוגן-וקונסקוונס** (ephemeral) — לא תצוגתית-ריקה, לא כתיבה ל-DB.
3. ✅ **"הכי טוב עם הורה, עובד גם בלי"** — coaching-line רכה, בלי presence-gate, ילד-לבד לא נתקע.

**כולן נסגרו (Adi, 2026-12-03):**
4. ✅ **teens:** בחירת-התחלה + focus יחיד, **בלי רגע buddy** (buddy נשאר junior-only ~6–11). דמות שמנופפת/מבקשת שם נקראת ילדותית לבן-נוער; teens מקבלים אוטונומיה.
5. ✅ **scope:** רעיון D ורעיון C **מחוץ** לחבילה — כל אחד חבילה עתידית. שומר את C1 קטן וניתן למשלוח.
6. ✅ **קופי:** כיוון מאושר (Gemini + Adi) — ראה את הטבלה ב-`SPEC.md` §7.1 (קנוני). ליטוש מחרוזות סופי ב-implementation.

> הקופי המאושר מפורט ב-`SPEC.md` §7.1 (קנוני). בקצרה: שורת-הורה "Let {name} take this first one — you can sit right there with them"; כותרת junior "Your pick."; כותרת teen "Your call."; swap "Or this one"; ברכת buddy "Hey! I'm right here with you."; שם buddy "Got a name for me?".

---

## 8. סדר ו-exit deliverables

לפי `CLAUDE.md`: כל chunk מציג diff ומחכה לאישור; exit deliverables לפי `SPEC_SYNC.md`; שורת `STATUS.md` per chunk; Values re-check מול התנהגות ממומשת; `INTEGRATION_LEARNINGS.md` על הפתעה; **TESTS** כולל מטריצת degrade ל-`pickFirstMission` (0/1/all-untimed), flag per-child עם 2 ילדים, נתיב ילד-לבד ללא dead-end, RTL, parity web. שום דבר לא נבנה עד `approved, proceed`.

*לא נכתב קוד. עם אישור → Package Design → בנייה chunk-by-chunk.*
