import stage1 from '../assets/dikw/stage-1.webp'
import stage2 from '../assets/dikw/stage-2.webp'
import stage3 from '../assets/dikw/stage-3.webp'
import stage4 from '../assets/dikw/stage-4.webp'
import stage1s from '../assets/dikw/stage-1-1400.webp'
import stage2s from '../assets/dikw/stage-2-1400.webp'
import stage3s from '../assets/dikw/stage-3-1400.webp'
import stage4s from '../assets/dikw/stage-4-1400.webp'
import close1 from '../assets/dikw/close-1.webp'
import close2 from '../assets/dikw/close-2.webp'
import close3 from '../assets/dikw/close-3.webp'
import close4 from '../assets/dikw/close-4.webp'
import dikwLayout from '../assets/dikw/layout.json'

/* פרק 3 — "מאמצי המחקר ויצירת ידע" כלומדה רציפה: מבנה התצוגה בלבד.
   הטקסט כולו נשאר ב-chapter-3.js כפי שהוא; כאן רק לאן כל דבר מוביל ואיך
   הוא מוצג. כל שם כאן הוא מחרוזת שכבר קיימת בתוכן הפרק (פריטי "מה נלמד"
   שבשקף המקור, שמות המסכים) — לא תוכן חדש. הקובץ אינו נבדק מול ה-PPTX. */

/* שש תחנות הניווט — תפריט הצד (ובמובייל — פס אופקי). id הוא המקטע
   שבו התחנה מתחילה. מסך "מה נלמד" (שקף 50) הוסר, ולכן התחנה הראשונה
   מפנה אל סרטון הפתיחה — המקטע הראשון של הפרק בפועל */
export const STATIONS = [
  { id: 'icy3-s49', label: 'מה נלמד' },
  { id: 'icy3-s51', label: 'הפעולה המחקרית' },
  { id: 'icy3-s54', label: 'תהליך העבודה המחקרי' },
  { id: 'icy3-s62', label: 'רמות מחקר' },
  { id: 'icy3-s66', label: 'תרגול מסכם' },
  { id: 'icy3-s76', label: 'לסיכום' },
]

/* שלושת מסכי החלוקה (63–65), לפי סדר שלוש דרכי החלוקה שבשקף 62 — כל
   אחד מהם מוצג ברכיב משלו */
export const DIVIDE_TARGETS = ['icy3-s63', 'icy3-s64', 'icy3-s65']

/* "שאלה למחשבה" (שקף 52): הסיבות (שקף 53) נחשפות בלחיצה — הלומד חושב
   רגע לפני שהוא רואה את התשובה. הכיתוב על הכפתור הוא מילת ממשק. */
export const REFLECT_CTA = 'חשבו רגע לפני שממשיכים'

/* "לסיכום" (שקף 76): המשפט האחרון של הפסקה האחרונה מודגש בטיפוגרפיה
   בלבד — הטקסט נשאר אותו טקסט, באותה פסקה */
export const SUMMARY_EMPHASIS = 'ראוי לו לחוקר שיימצא באופן קבוע בהלך רוח ספקני וייגש למשימה בחרדת קודש.'

/* השם העברי של כל רמה בלי הקוד שבסוגריים — "נתונים (DATA)" → נתונים. הקוד
   מוצג על המדרגה ככיתוב הפירמידה שבשקף (pyramid), והשם המלא נמסר לקוראי מסך */
export const levelHebrew = (name) => name.replace(/\s*\([A-Z]+\)\s*$/, '')

/* "הפעולה המחקרית – מידע וידע" (שקף 52) — זירת ארבע הרמות. הרינדורים
   נבנים ב-Blender (tools/dikw-stage): בכל אחד מוארת במה אחת — stage-N
   (הזירה כולה, 2400 ו-1400 פיקסלים) ו-close-N (מבט קרוב לטלפון).
   layout.json — מיקום כל במה בתמונה, באחוזים (נכתב באותו רינדור). */
export const DIKW_FRAMES = [
  { src: stage1, small: stage1s, close: close1 },
  { src: stage2, small: stage2s, close: close2 },
  { src: stage3, small: stage3s, close: close3 },
  { src: stage4, small: stage4s, close: close4 },
]
export const DIKW_LAYOUT = dikwLayout

/* סמל לכל רמה, לפי הסדר: מסד נתונים, מסמך, רשת קשרים, נורה */
export const DIKW_ICONS = ['data', 'info', 'knowledge', 'wisdom']

/* מילות הממשק של הזירה — ניווט ומסך מלא, לא תוכן */
export const DIKW_UI = {
  prev: 'הקודם',
  next: 'הבא',
  of: (i, n) => `רמה ${i} מתוך ${n}`,
  enterFull: 'מסך מלא',
  exitFull: 'יציאה ממסך מלא',
}
