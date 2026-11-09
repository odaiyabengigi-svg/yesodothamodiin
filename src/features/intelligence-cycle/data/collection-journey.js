import sourceOpen from '../assets/source-open.webp'
import sourceSemi from '../assets/source-semi.webp'
import sourceCovert from '../assets/source-covert.webp'
import methodSigint from '../assets/method-sigint.webp'
import methodVisint from '../assets/method-visint.webp'
import methodOsint from '../assets/method-osint.webp'
import methodHumint from '../assets/method-humint.webp'

/* פרק 2 — "מאמצי האיסוף" כמסע: מבנה התצוגה בלבד. הטקסט כולו נשאר
   ב-chapter-2.js כפי שהוא; כאן רק לאן כל דבר מוביל ואיך הוא מוצג.
   כל שם כאן הוא מחרוזת שכבר קיימת בתוכן הפרק (פריטי "מה נלמד" שבשקף
   המקור, שמות השיטות שבכותרות) — לא תוכן חדש. הקובץ אינו נבדק מול ה-PPTX. */

/* חמש תחנות הניווט — סרגל ההתקדמות בצד (ובמובייל — פס אופקי). id הוא
   המקטע שבו התחנה מתחילה. מסך "מה נלמד" (שקף 35) הוסר, ולכן התחנה
   הראשונה מפנה אל סרטון הפתיחה — המקטע הראשון של הפרק בפועל */
export const STATIONS = [
  { id: 'icy2-s34', label: 'מה נלמד' },
  { id: 'icy2-s36', label: 'המקור לאיסוף' },
  { id: 'icy2-s39', label: 'שיטות האיסוף' },
  { id: 'icy2-s45', label: 'שאלות תרגול' },
  { id: 'icy2-s46', label: 'תרגול מסכם' },
]

/* שמות הקבוצות — כותרות האזורים המקובצים (מתוך פריטי "מה נלמד" שבשקף המקור) */
export const GROUP_TITLES = { sources: 'המקור לאיסוף', methods: 'שיטות האיסוף' }

/* רצף החשיפה של המקורות — לפי שדה scale שבכל מסך מקור */
export const SOURCE_SCALE = ['גלוי', 'חצי גלוי', 'חשאי']

/* תמונת הכרטיס של כל מקור, לפי scale: עמדת מידע גלוי בחדר מבצעים, דו"ח
   מודיעין חצי גלוי, תיק צבאי סודי עם מנעול. המקור: src/assets/images (PNG);
   כאן בקידוד WebP ברוחב 1600 — אותו חיתוך, בלי עריכה */
export const SOURCE_IMAGES = [sourceOpen, sourceSemi, sourceCovert]

/* ארבע התחנות של שיטות האיסוף: הקוד והשם העברי כפי שהם בכותרת השיטה,
   סמל הלשונית, ותמונת הפאנל (המקור ב-src/assets/images, PNG; כאן WebP
   ברוחב 1600 — אותו חיתוך, בלי עריכה) */
export const METHODS = {
  'icy2-s40': { code: 'SIGINT', name: 'מודיעין אותות', icon: 'sigint', image: methodSigint },
  'icy2-s41': { code: 'VISINT', name: 'מודיעין חזותי', icon: 'visint', image: methodVisint },
  'icy2-s42': { code: 'OSINT', name: 'מודיעין גלוי', icon: 'osint', image: methodOsint },
  'icy2-s43': { code: 'HUMINT', name: 'מודיעין אנושי', icon: 'humint', image: methodHumint },
}

/* סרטון שמוצג פתוח על רקע העמוד — כותרת ונגן בלבד, בלי משטח סביבם */
export const PLAIN_VIDEOS = new Set(['icy2-s39'])
