/* בדיקת נאמנות התוכן של "מארז התרעה" מול המצגת.

   הרצה:  node src/features/warning-package/qa/check-content.mjs

   המקור: qa/source-pptx-text.json — כל הפסקאות ותאי הטבלאות של 78 השקפים
   ב"מארז התרעה.pptx", שקף אחר שקף, כפי שחולצו מקובץ המצגת.

   שתי בדיקות:
   1. כיסוי — כל פסקה בכל שקף נמצאת בקובצי הפרקים (data/chapter-N.js),
      מילה במילה. פסקה שפוצלה לשדות (למשל "אפשרויות: שיבוש | מניעה | סיכול")
      נחשבת מכוסה כשכל חלקיה נמצאים.
   2. מקוריות — כל מחרוזת בקובצי הפרקים לקוחה מן המצגת, כך שלא נוסף
      לתוכן טקסט שאינו במקור. (מילות הממשק נמצאות ב-data/ui.js ואינן נבדקות.)

   NOT_DISPLAYED — הערות של המצגת על עצמה, שאינן תוכן ללומד. הן אינן
   מוצגות כטקסט, והסיבה לכל אחת רשומה כאן ובמסמך המיפוי. */
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import * as c1 from '../data/chapter-1.js'
import * as c2 from '../data/chapter-2.js'
import * as c3 from '../data/chapter-3.js'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
const source = JSON.parse(fs.readFileSync(here('./source-pptx-text.json'), 'utf8'))

const NOT_DISPLAYED = {
  6: {
    'תשובות מסומנות בתמונה': 'כותרת עמודת התשובות — התשובות משמשות כמפתח לבדיקה, ואינן מוצגות מראש',
    'התשובות בטבלה משקפות את הסימונים והווי הירוק שמופיעים בתמונה.': 'הערה על מקור מפתח התשובות',
  },
  9: { 'התשובות משקפות את הסימונים המופיעים בתמונה.': 'הערה על מקור מפתח התשובות' },
  21: { 'להלן תמלול ארבע התמונות שצירפת, לפי הסדר, תוך שמירה על התוכן והניסוח המקורי.': 'הערת תמלול שנשארה בשקף; אינה תוכן' },
  64: { 'התאים הריקים נשארו ריקים בהתאם לתמונה המקורית.': 'הערה על הטבלה — התאים אכן נשארו ריקים' },
  67: { 'הערת שוליים: הקטע מוצג רק אם הלומדים טועים.': 'הוראת תצוגה — מיושמת: המשוב מוצג רק אחרי טעות' },
}

/* REMOVED — חריגה ממוקדת: תוכן מן המצגת שהוסר מן הלומדה בהחלטה מכוונת.
   שקף 29 ("נושאי הלמידה" של "יסודות ההתרעה") הוסר כדי שהפרק ייפתח ישר
   בסרטון "מושגי יסוד בהתרעה", כמו פרקי "מעגל המודיעין". רק הפסקאות שאינן
   מופיעות בשום מקום אחר רשומות כאן; יתר השקף עדיין נבדק כרגיל. */
const REMOVED = {
  29: {
    'בלומדה הקודמת עסקנו בצורך בהתרעה ובהבדלים בין סוגי התרעות.': 'פסקת מבוא של שקף 29 — הוסר',
    'לומדה זו היא השנייה מתוך שלוש במארז ההתרעה, ובה נלמד על מושגים המשמשים אותנו במחקר ההתרעה.': 'פסקת מבוא של שקף 29 — הוסר',
    'נושאי הלמידה': 'כותרת רשימת הנושאים של שקף 29 — הוסר',
    'לחצו על כל נושא להרחבה.': 'ההנחיה של שקף 29 — הוסר (מופיעה גם בשקף 59, שם הוסרה גם היא)',
  },
  /* שקף 59 ("מה נלמד?"): הנושאים הם רשימה סטטית, ולכן ההנחיה ללחוץ הוסרה;
     כותרת הרשימה מוצגת כ"הנושאים בפרק" (data/ui.js), לבקשת המשתמש */
  59: {
    'לחצו על כל נושא להרחבה.': 'ההנחיה ללחוץ — הוסרה, הנושאים אינם לחיצים',
    'הנושאים:': 'כותרת הרשימה — מוחלפת ב"הנושאים בפרק" (ui.learnTopics)',
  },
}

/* כל המחרוזות שבקובצי הפרקים (בלי מזהי ניווט ושמות קבצים) */
const SKIP_KEYS = new Set(['to', 'image'])
const strings = []
const walk = (v, key) => {
  if (typeof v === 'string') {
    if (!SKIP_KEYS.has(key)) strings.push(v.replace(/\*\*/g, ''))
  } else if (Array.isArray(v)) v.forEach((x) => walk(x, key))
  else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k))
}
;[c1, c2, c3].forEach((m) => walk({ ...m }))
const set = new Set(strings)
const haystack = strings.join('\n')

const SEPARATORS = /\s*(?:: | \| |, | \/ | _{3,})\s*/
const covered = (raw) => {
  const p = raw.replace(/\s*_{3,}$/, '') // קו המילוי שבשקף 66 הוא שדה כתיבה
  if (set.has(p) || haystack.includes(p)) return true
  const parts = p.split(SEPARATORS).map((s) => s.trim().replace(/[.:]$/, '')).filter(Boolean)
  return parts.length > 1 && parts.every((part) => haystack.includes(part))
}

const problems = []
let total = 0
let skipped = 0
let removed = 0
for (const [slide, paras] of Object.entries(source)) {
  for (const p of paras) {
    total += 1
    if (NOT_DISPLAYED[slide]?.[p]) {
      skipped += 1
      continue
    }
    if (REMOVED[slide]?.[p]) {
      removed += 1
      continue
    }
    if (!covered(p)) problems.push(`שקף ${slide}: חסר — ${p.slice(0, 90)}`)
  }
}

const sourceText = Object.values(source).flat().join('\n')
for (const s of set) {
  if (!sourceText.includes(s)) problems.push(`מחרוזת שאינה במצגת — ${s.slice(0, 90)}`)
}

/* מבנה: 5 מקרי בוחן, 10 שאלות, 78 שקפים */
if (Object.keys(source).length !== 78) problems.push('מספר השקפים במקור אינו 78')
if (c1.failures.cases.length !== 5) problems.push('מספר מקרי הבוחן אינו 5')
if (c2.quiz.questions.length !== 10) problems.push('מספר שאלות התרגול המסכם אינו 10')
if (c2.quiz.questions.some((q) => q.options.length !== 5 || q.answer < 0)) problems.push('שאלה בתרגול המסכם בלי 5 אפשרויות או בלי תשובה מסומנת')
if (c3.bank.rows.length !== 5 || c3.bank.rows.some((r) => r.length !== 8)) problems.push('טבלת שוד הבנק אינה 5 שורות × 8 עמודות')
if (c3.usage.rows.length !== 2 || c3.usage.rows.flat().some((cell) => cell !== '')) problems.push('טבלת אופן השימוש אינה ריקה כמו במצגת')

if (problems.length) {
  console.error(`✗ ${problems.length} בעיות:\n` + problems.join('\n'))
  process.exit(1)
}
console.log(`✓ ${total - skipped - removed} פסקאות ותאים מ-78 שקפים נמצאו מילה במילה (${skipped} הערות מצגת אינן מוצגות, ראו NOT_DISPLAYED; ${removed} הוסרו בכוונה, ראו REMOVED).`)
console.log(`✓ ${set.size} מחרוזות בקובצי הפרקים — כולן מן המצגת.`)
