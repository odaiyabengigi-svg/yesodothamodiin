/* פרק 2 — "מאמצי האיסוף" כמסע: מבנה התצוגה בלבד. הטקסט כולו נשאר
   ב-chapter-2.js כפי שהוא; כאן רק לאן כל דבר מוביל ואיך הוא מוצג.
   כל שם כאן הוא מחרוזת שכבר קיימת בתוכן הפרק (פריטי "מה נלמד", שמות
   השיטות שבכותרות) — לא תוכן חדש. הקובץ אינו נבדק מול ה-PPTX. */

/* חמש תחנות הניווט — סרגל ההתקדמות בצד (ובמובייל — פס אופקי). id הוא
   המקטע שבו התחנה מתחילה */
export const STATIONS = [
  { id: 'icy2-s35', label: 'מה נלמד' },
  { id: 'icy2-s36', label: 'המקור לאיסוף' },
  { id: 'icy2-s39', label: 'שיטות האיסוף' },
  { id: 'icy2-s45', label: 'שאלות תרגול' },
  { id: 'icy2-s46', label: 'תרגול מסכם' },
]

/* כרטיסי "מה נלמד": לאיזה מקטע מוביל כל פריט, והסמל שלו */
export const LEARN_TARGETS = {
  'המקור לאיסוף': { target: 'icy2-s36', icon: 'sources' },
  'שיטות האיסוף': { target: 'icy2-s39', icon: 'methods' },
  'תרגול מסכם': { target: 'icy2-s46', icon: 'practice' },
}

/* שמות הקבוצות — כותרות האזורים המקובצים (מתוך פריטי "מה נלמד") */
export const GROUP_TITLES = { sources: 'המקור לאיסוף', methods: 'שיטות האיסוף' }

/* רצף החשיפה של המקורות — לפי שדה scale שבכל מסך מקור */
export const SOURCE_SCALE = ['גלוי', 'חצי גלוי', 'חשאי']

/* ארבע התחנות של שיטות האיסוף: הקוד והשם העברי כפי שהם בכותרת השיטה */
export const METHODS = {
  'icy2-s40': { code: 'SIGINT', name: 'מודיעין אותות', icon: 'sigint' },
  'icy2-s41': { code: 'VISINT', name: 'מודיעין חזותי', icon: 'visint' },
  'icy2-s42': { code: 'OSINT', name: 'מודיעין גלוי', icon: 'osint' },
  'icy2-s43': { code: 'HUMINT', name: 'מודיעין אנושי', icon: 'humint' },
}

/* סרטון שמוצג כאזור מעבר כהה בין שני חלקי הפרק */
export const BAND_VIDEOS = new Set(['icy2-s39'])
