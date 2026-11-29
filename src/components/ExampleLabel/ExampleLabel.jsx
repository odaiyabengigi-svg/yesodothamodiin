import { Fragment } from 'react'

/* תווית הדוגמה — כלל אחד לכל האתר: המילה "דוגמה:" או "לדוגמה:" (וגם
   הכתיב "דוגמא:" / "לדוגמא:" שבחלק מקובצי המקור), יחד עם הנקודתיים,
   מוצגת במשקל מודגש; תוכן הדוגמה שאחריה נשאר במשקל הטקסט הרגיל.
   ההדגשה היא <strong> בלבד — בלי שינוי בגודל, בצבע או במרווחים.

   התווית מזוהה רק כמילה שלמה: בתחילת הטקסט או אחרי רווח / סוגר פותח,
   ולכן "בדוגמה:" או מילה שמכילה "דוגמה" אינן מושפעות. */
export const EXAMPLE_LABEL_RE = /(^|[\s(])(ל?דוגמ[הא]:)/g

/**
 * מפצל טקסט ומדגיש בו כל תווית דוגמה. render — עיבוד של קטעי הטקסט
 * שבין התוויות (למשל bidi של "מעגל המודיעין"); ברירת המחדל — הטקסט עצמו.
 * טקסט בלי תווית חוזר כמות שהוא (אחרי render).
 */
export function withExampleLabel(text, render = (t) => t) {
  if (typeof text !== 'string' || !/ל?דוגמ[הא]:/.test(text)) return render(text)
  const out = []
  let last = 0
  let k = 0
  EXAMPLE_LABEL_RE.lastIndex = 0
  for (let m = EXAMPLE_LABEL_RE.exec(text); m; m = EXAMPLE_LABEL_RE.exec(text)) {
    const start = m.index + m[1].length
    if (start > last) out.push(<Fragment key={k++}>{render(text.slice(last, start))}</Fragment>)
    out.push(
      <strong className="example-label" key={k++}>
        {m[2]}
      </strong>,
    )
    last = start + m[2].length
  }
  if (last < text.length) out.push(<Fragment key={k++}>{render(text.slice(last))}</Fragment>)
  return out
}

/** רכיב עוטף לאותו כלל: <ExampleText text="..." /> */
export default function ExampleText({ text, render }) {
  return <>{withExampleLabel(text, render)}</>
}
