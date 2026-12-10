# SPEC — pkg/money-reward-choice

**מקור:** A1 ב-[`TEEN_FEATURES_2026-12-10.md`](../../research/TEEN_FEATURES_2026-12-10.md); החלטת Adi 2026-12-10 ("בשניהם יש ערך, לתת להורה/נער לבחור"). נבנה על [`pkg/money-conversion-reward`](../money-conversion-reward/SPEC.md). Memory: `project_money_reward_choice_framing`.
**gate:** עכשיו (לא תלוי בפיילוט הנוער). **גודל:** S–M. **סטטוס:** BUILT 2026-12-10 — migration LIVE בפרוד, קוד ב-PR (ראה STATUS.md). ממתין למיזוג + Hat-4.

---

## Target state

פרס ההמרה BUFFs→כסף יוכל לקבל **מסגור אחד משניים**, כי לכל אחד ערך אחר:

1. **בזבוז (`spend`)** — ההתנהגות הקיימת: BUFFs → מזומן שההורה משלם על משהו שהנער אוהב. סיפוק מיידי.
2. **חיסכון (`save`)** — BUFFs → כסף ש**ההורה שומר כחיסכון**; כל מימוש *מוסיף* לסכום רץ שהנער רואה גדל. מלמד דחיית-סיפוק וחיסכון אמיתי (Pillar 3), בלי להזריק מזומן אוטומטית.

המטבע נשאר currency-agnostic (`getCurrencySymbol()`), והפרס עדיין **מאושר-הורה ולא-נזרע** — זה לא נוגע בכלל Pillar-1 של `money-conversion-reward`.

## Why this shape

- העצמאות הכלכלית היא מנוף-נוער מובהק, אבל **שתי צורות**: מיידי (בזבוז) מול דחוי (חיסכון). ADHD מתקשה בתגמול-דחוי — ולכן דווקא **חיסכון עם סכום-רץ גלוי** הופך את הדחוי למוחשי (רואים אותו גדל), וזה ההבדל מ"פשוט לשים כסף בצד".
- החיסכון-אצל-ההורה מעגן ישירות את התזה: **ההורה מחזיק את הפרסים האמיתיים** ([`TEEN_DIRECTION`](../../research/TEEN_DIRECTION_2026-12-07.md) §1) — כאן ההורה הוא גם ה"בנק".

## מצב קוד קיים (אומת 2026-12-10)

- `store_rewards.cash_value numeric` (nullable) — פרס הוא "כסף" ⇔ `cash_value != null` ([ParentRewardsScreen.tsx:222](../../../src/screens/parent/ParentRewardsScreen.tsx)).
- מודל יחיד add/edit; `cashMode` state נכנס ל"cash mode"; `openCashModal` ממלא מראש מ-`MONEY_CONVERSION_REWARD` + `calcMoneyRewardCredits` (5×70%).
- `reward_redemptions` = טבלת-היסטוריה; `approve_reward_redemption` (migration 057) מנכה אטומית ומסמן. → **הסכום-המצטבר של חיסכון נגזר מהיסטוריית המימושים המאושרים — אין צורך בטבלת-יתרה חדשה.**
- מסכי הילד (`ChildRewardsScreen` מנטה + `GamerRewardsScreen`) כבר מרנדרים `= {symbol}{amount}` ל-cash_value.

## Behaviour contract (v1)

1. **בחירת-מסגור (מי בוחר) — `gate להכרעת Adi`.** v1 מוצע: **ההורה בוחר** ביצירת פרס-הכסף — toggle במודל ה-cash: `לבזבוז עכשיו` / `לחיסכון אצלנו`. (היפוך-נוער = v1.1, ↓ Out of scope.) שומר על "ההורה מחזיק את הכלכלה".

2. **אחסון מצב** — `store_rewards.cash_mode text` nullable: `'spend'` | `'save'`. **null = legacy = spend** (תאימות-לאחור מלאה; כל פרסי-הכסף הקיימים ממשיכים כ-spend). 🧱 שינוי schema יחיד, additive — migration עם apply_migration, אישור מפורש (CLAUDE.md). mobile DB בלבד.

3. **מצב `spend`** — ללא שינוי. מימוש = מזומן חד-פעמי, ההורה משלם (כמו היום). כרטיס: `= {symbol}{amount}`.

4. **מצב `save`** — מכניקה זהה (ניכוי BUFFs + רישום מימוש דרך `approve_reward_redemption`), אבל:
   - **מסגור/copy:** "חיסכון אצל ההורה" במקום "המרה למזומן".
   - **סכום-רץ גלוי:** מסכי ההורה והילד מציגים `נחסך עד כה: {symbol}{N}`. **מימוש סופי (שונה מה-DESIGN המקורי):** `N` **מאוחסן ב-`store_rewards.saved_total`** ומוגדל בתוך ה-RPC `approve_reward_redemption` (migration 071), לא נגזר מהיסטוריה בזמן קריאה — אטומי, ובלי תלות ב-RLS של הילד על `reward_redemptions`. זה ה"פרס" של מצב-חיסכון: לראות אותו גדל. **הנער רואה את הסכום** (הכרעת Adi 2026-12-10) — חריג-מכוון יחיד לכלל "מסך-הילד מוסתר-מכסף" (IN-2026-12-10-02), רק למצב `save`.
   - **מימוש בפועל (payout):** נשאר ידני-הורה, כמו *כל* פרס ב-BUFF. v1 לא מוסיף flow-משיכה — ההורה והנער מסדרים את התשלום-בפועל מחוץ לאפליקציה; האפליקציה מחזיקה את הסיגנל (הסכום גדל), לא בנק.

5. **i18n** — מחרוזות חדשות (he+en) ל-toggle, לכותרת/תת-כותרת של מצב-חיסכון, ול"נחסך עד כה". עובר humanizer (feedback). כל ה-copy **DRAFT עד אישור Adi**.

6. **Parity** — TS + מסך קיים + migration; Android+Web זהה (ה-split היחיד אם בכלל = currency, שכבר מטופל).

## Decisions (הוכרעו 2026-12-10)

- **מי בוחר מסגור:** ✅ הורה-בלבד ב-v1 (toggle במודל). היפוך-נוער = v1.1.
- **יעד-חיסכון (goal):** ✅ רק סכום-רץ ב-v1, בלי יעד. יעד + חגיגת-הגעה = v1.1.
- **schema:** ✅ אושר — `cash_mode text` + `saved_total numeric default 0` (migration 071, LIVE בפרוד 2026-12-10).
- **הנער רואה את החיסכון:** ✅ כן (Adi) — חריג-מכוון יחיד לכלל מסך-הילד-מוסתר-מכסף, רק למצב `save`.

## Capability Check

- **CC יעשה:** migration (`cash_mode`), toggle במודל ה-cash ב-`ParentRewardsScreen`, גזירת-סכום ממימושים + תצוגה בכרטיס ההורה ובשני מסכי-הילד, i18n (he+en), typecheck/jest/i18n:check, docs (SPEC/STATUS/LEARNINGS), שורת RELEASE_QUEUE.
- **Adi (Hat-4):** מסך פרסים auth-gated → להרים על מכשיר/ווב: ליצור פרס-כסף במצב `save`, לאשר מימוש, לראות שהסכום-הרץ גדל אצל ההורה ובשני ה-themes של הילד.
- **Bottleneck:** מסכי הורה/ילד auth-gated → אין runtime headless; render-ווב של מסכי-ילד theme-gated לא אמין (תקדים).

## Values Check (9 — טיוטה, לאימות מול המימוש בסיום)

**Pillar 1 — Intrinsic Motivation**
1. רוצה בלי פרס-וירטואלי? — כסף/חיסכון אמיתי למטרה אמיתית שהנער בחר. ✅
2. קרוב לפרס-שהילד-בחר? — gated על מוטיבטור-כסף של הילד, מאושר-הורה, **לא-נזרע**. ✅
3. "רוצה" מול "חייב"? — opt-in; מצב-חיסכון דווקא מרסן בזבוז. ✅

**Pillar 2 — Positive Coaching**
1. השפלה/השוואה/כישלון? — אין; הסכום-הרץ רק מציג התקדמות חיובית. ✅
2. על "עוד אין מספיק"? — חוזר על ה-copy הבטוח הקיים; BUFFs לא אובדים. ✅
3. BUDDY סובל? — לא רלוונטי. ✅

**Pillar 3 — Independence-Building**
1. יותר מסוגל בלי האפליקציה? — בונה הרגלי-חיסכון וניהול-כסף אמיתיים. ✅✅ (הלב של מצב-חיסכון)
2. לילד יש קול? — gated על המוטיבטור שלו; v1.1 ייתן לו גם להציע מסגור. ✅
3. נחוץ בעוד 6 חודשים? — פיגום להרגלי-כסף, דוהה כמו השאר. ✅

## Out of scope (מסומן, לא נבנה ב-v1)

- **היפוך-נוער: הנער מציע מסגור** (parent = nominator, teen = HOW) → v1.1, דרך מנגנון child-suggestion הקיים; ההורה מאשר.
- **יעד-חיסכון + חגיגת-הגעה + flow-משיכה** → v1.1 (דורש אולי `savings_goal` + מצב "נמשך").
- **payout אוטומטי / FX / מטבע-מאוחסן** — כמו ב-`money-conversion-reward`, מחוץ לגבול; מימוש ידני-הורה.
- **הזרעה אוטומטית של פרס-כסף** — נשאר אסור בכוונה (Pillar 1).
