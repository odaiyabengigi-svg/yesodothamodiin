/* מצב הפתיח של האתר — מקור אמת אחד לשאלה אם הפתיח מוצג עכשיו, ובאיזו גרסה.

   ההחלטה הראשונה מתקבלת עוד לפני שהקוד נטען: סקריפט קטן ב-index.html קובע
   את data-intro על <html> (full · short · static), כדי שהמסך הכהה יופיע
   כבר בציור הראשון של הדף, בלי הבזק בהיר לפני הפתיח. כאן רק קוראים אותה.

   גרסאות:
     full   — ביקור ראשון: הפתיח המלא (כשבע שניות).
     short  — ביקור חוזר: גרסה קצרה של פחות משתי שניות.
     static — הפחתת תנועה, ביקור ראשון: מסך סטטי עם הכותרת וכפתור כניסה.
   בביקור חוזר עם הפחתת תנועה אין פתיח כלל.

   הפתיח מוצג רק בטעינה של מסך בחירת הלומדה (/). ניווט פנימי אליו אינו
   מפעיל אותו שוב; הפעלה חוזרת נעשית רק מן הכפתור במסך הבית (replayIntro). */

/* אותו מפתח בדיוק כתוב גם בסקריפט שב-index.html */
export const SEEN_KEY = 'site-intro-seen'

const MODES = ['full', 'short', 'static']
const listeners = new Set()

function bootMode() {
  if (typeof document === 'undefined') return null
  const mode = document.documentElement.getAttribute('data-intro')
  return MODES.includes(mode) ? mode : null
}

/* run — מונה הפעלות. משמש כמפתח של שכבת הפתיח, כך שכל הפעלה נבנית מחדש
   ומתחילה את ציר הזמן מאפס. replay — הפעלה מכפתור במסך הבית; opener —
   הכפתור שהפעיל אותה, שאליו חוזר הפוקוס בסיום. */
let state = { mode: bootMode(), run: 1, replay: false, opener: null }

function emit(next) {
  state = next
  listeners.forEach((listener) => listener())
}

export function subscribeIntro(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getIntroState() {
  return state
}

export function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/* localStorage בלבד. בדפדפן שחוסם אחסון — אין מה לזכור, וזה בסדר. */
export function markIntroSeen() {
  try {
    window.localStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* אחסון חסום — הפתיח המלא יוצג שוב בביקור הבא */
  }
}

/** הפעלה חוזרת מן המסך הראשי — תמיד הפתיח המלא (או המסך הסטטי בהפחתת תנועה) */
export function replayIntro(opener = null) {
  if (state.mode) return
  emit({ mode: prefersReducedMotion() ? 'static' : 'full', run: state.run + 1, replay: true, opener })
}

export function closeIntro() {
  if (!state.mode) return
  emit({ mode: null, run: state.run, replay: false, opener: null })
}
