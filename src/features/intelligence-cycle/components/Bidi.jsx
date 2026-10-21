/* בידוד כיווניות לקטעים לועזיים בתוך טקסט עברי.

   בשורה עברית, קטע כמו "(SIGINT – Signals Intelligence)" מתפרק בשבירת
   שורה: הסוגריים והקו נשארים בשורה אחת והמילים בשנייה, בסדר הפוך. כאן
   כל רצף לועזי — מילים, והקווים, הנקודות והפסיקים שבין מילה למילה,
   ועם הסוגריים שצמודים אליו — נעטף ב-<bdi dir="ltr"> ונקרא כיחידה אחת.
   רצף קצר (עד 24 תווים, כמו "(Scenario-Driven)") אף אינו נשבר באמצעו;
   רצף ארוך רשאי להישבר, אחרת בטלפון הוא היה חורג מרוחב המסך.

   זה שינוי הצגה בלבד: הטקסט עצמו, תו בתו, נשאר כפי שהוא בנתונים. */
const RUN = /\(?[A-Za-z][A-Za-z0-9]*(?:(?:[ \-–'’/&.]|, )+[A-Za-z0-9]+)*\)?/g
const KEEP_WHOLE = 24

export function bidi(text) {
  if (typeof text !== 'string' || !/[A-Za-z]/.test(text)) return text
  const out = []
  let last = 0
  for (const m of text.matchAll(RUN)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push(
      <bdi key={m.index} dir="ltr" className={m[0].length <= KEEP_WHOLE ? 'icy-ltr icy-ltr--whole' : 'icy-ltr'}>
        {m[0]}
      </bdi>,
    )
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/* אותו בידוד למחרוזת פשוטה — לתוויות שמוצגות ברכיבים שאינם של הלומדה
   (תפריט "תוכן הפרק"): תווי הבידוד של יוניקוד, LRI ו-PDI, במקום תגית */
export function isolate(text) {
  return typeof text === 'string' ? text.replace(RUN, (m) => `⁦${m}⁩`) : text
}
