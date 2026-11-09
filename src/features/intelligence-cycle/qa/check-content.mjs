// בדיקת שלמות ונאמנות התוכן של "מעגל המודיעין" מול קובץ המקור.
//
//   node src/features/intelligence-cycle/qa/check-content.mjs
//
// 1. נאמנות — כל מחרוזת תוכן בקובצי הפרקים חייבת להופיע, תו בתו, בטקסט
//    השקפים של הפרק (source-pptx-text.json). ההשוואה סלחנית לרווחים בלבד.
// 2. כיסוי — כל פסקה בכל שקף חייבת להופיע בנתונים, אחרת היא דווחת כחסרה.
//    חריגים ידועים (שאריות עימוד, מפתחות תשובה שהפכו לנתוני תרגול) מפורטים
//    ב-ALLOWED_MISSING עם הסבר.
// 3. מיפוי — כל אחד מ-86 השקפים ממופה למסך אחד לפחות, חוץ משקפים שהוסרו
//    במכוון (REMOVED_SLIDES) — הם מדווחים בנפרד, עם הסיבה.
import { readFileSync } from 'node:fs'
import { REMOVED_SLIDES } from './removed-slides.mjs'
import { screens as ch1 } from '../data/chapter-1.js'
import { screens as ch2 } from '../data/chapter-2.js'
import { screens as ch3 } from '../data/chapter-3.js'
import { screens as ch4 } from '../data/chapter-4.js'
import { chapters } from '../data/course.js'

const source = JSON.parse(readFileSync(new URL('./source-pptx-text.json', import.meta.url), 'utf8'))
const slideText = (n) => [...source.slides[n - 1].paragraphs, ...source.slides[n - 1].diagram]

const squash = (s) => s.replace(/\s+/g, ' ').trim()
const bare = (s) => s.replace(/\s+/g, '')

/* מפתחות שאינם טקסט מן המקור */
/* display — כותרת כפי שהיא מוצגת כשהיא שונה מן המקור (למשל "הידעת?" במקום
   "הידעת? הידעת?"); title נשאר כבמקור ונבדק */
/* icons — שמות סמלים לפריטי רשימה; marks — מונחים מתוך הטקסט שמודגשים בתצוגה */
const NOT_TEXT = new Set(['id', 'kind', 't', 'target', 'key', 'alt', 'answerSource', 'term', 'layout', 'highlight', 'a11yLabel', 'marker', 'type', 'display', 'icons', 'marks'])

function collect(node, out, key = '') {
  if (typeof node === 'string') {
    if (!NOT_TEXT.has(key)) out.push(node)
  } else if (Array.isArray(node)) {
    node.forEach((x) => collect(x, out, key))
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) collect(v, out, k)
  }
  return out
}

/* פסקאות שאינן אמורות להופיע בנתונים כפי שהן — וההסבר לכל אחת */
const ALLOWED_MISSING = {
  2: { 'סרטון 2': 'הוסר לבקשת צוות התוכן — במסך מוצג רק סרטון 1', 'סרטון 3': 'כנ"ל' },
  15: { '.': 'שארית עימוד — נקודה בודדת בשורה' },
  51: { '1.': 'מספור שהוזן כטקסט; המספרים מוצגים כמספור הרשימה', '2. הניסיון והידע הקודם': 'מאוחד עם השורה שאחריו למשפט אחד', '3.': 'כנ"ל', '.': 'הנקודה חוברה לסוף המשפט שלפניה' },
  22: {
    '○ הפצה והנגשההמרגלים מנתחים את המידע שאספו, מתארים את מאפייני הארץ ואת האיומים האפשריים ומציגים את משמעות הממצאים. זהו שלב המחקר וההערכה במעגל המודיעין.':
      'האפשרות האחרונה והמשוב צמודים במקור בשורה אחת; בנתונים הם מופרדים, כל אחד במקומו',
  },
  52: { '1. נתונים (DATA)': 'מוצג כרמה ממוספרת', '2. מידע (INFORMATION)': 'כנ"ל', '3. ידע/הבנה (KNOWLEDGE)': 'כנ"ל', '4. חוכמה/תבונה (WISDOM)': 'כנ"ל' },
}

/* שקפים שבהם שורת המקור מכילה גם את מפתח התשובה. השורה עצמה אינה מוצגת
   כפי שהיא — הטענה או המשפט מוצגים, והתשובה הופכת לנתוני התרגול. במקום
   לפטור אותן, הבדיקות המבניות שבסוף הקובץ מוודאות שכל חלק נשמר. */
const STRUCTURAL = {
  85: (para) => /נכון/.test(para),
  86: (para) => /________|\d,|נגישות\.$/.test(para),
}

const chaptersData = { 1: ch1, 2: ch2, 3: ch3, 4: ch4 }
let problems = 0
const covered = new Set()

for (const ch of chapters) {
  const screens = chaptersData[ch.n]
  const [from, to] = ch.slides
  const range = []
  for (let n = from; n <= to; n++) range.push(n)

  const hay = squash(range.flatMap(slideText).join(' \n '))
  const hayBare = bare(hay)
  // מסך הפתיחה של הפרק מקבל את הכותרות שלו מ-course.js
  const strings = collect([ch.kicker, ch.title, screens], [])
  const dataText = squash(strings.join(' \n '))
  const dataBare = bare(dataText)

  // מיפוי שקפים
  for (const s of screens) {
    for (const n of s.slides ?? [s.slide]) covered.add(n)
  }

  // נאמנות
  const bad = []
  const spacing = []
  for (const str of strings) {
    const needle = squash(str)
    if (!needle) continue
    if (hay.includes(needle)) continue
    if (hayBare.includes(bare(needle))) spacing.push(needle)
    else bad.push(needle)
  }

  // כיסוי
  const missing = []
  for (const n of range) {
    if (REMOVED_SLIDES[n]) continue
    for (const p of slideText(n)) {
      // סימן העיגול (○), התבליט (•) והקו המוביל (-) שבמקור מייצגים פקד בחירה או
      // תבליט — הפקד או התבליט עצמו מוצג
      const para = squash(p).replace(/^[○•-]\s+/, '')
      if (!para || para === '- בלמ"ס -') continue
      if (ALLOWED_MISSING[n]?.[para]) continue
      if (STRUCTURAL[n]?.(para)) continue
      if (dataText.includes(para) || dataBare.includes(bare(para))) continue
      missing.push(`[${n}] ${para}`)
    }
  }

  console.log(`\nפרק ${ch.n} — ${strings.length} מחרוזות`)
  if (bad.length) {
    problems += bad.length
    console.log(`  ✗ ${bad.length} מחרוזות שאינן בשקפים:`)
    bad.forEach((b) => console.log('    · ' + b))
  }
  if (spacing.length) console.log(`  ~ ${spacing.length} מחרוזות שונות ברווחים בלבד`)
  if (missing.length) {
    problems += missing.length
    console.log(`  ✗ ${missing.length} פסקאות מן השקפים שאינן בנתונים:`)
    missing.forEach((m) => console.log('    · ' + m))
  }
  if (!bad.length && !missing.length) console.log('  ✓ כל המחרוזות נמצאות בשקפים, וכל פסקה בשקפים נמצאת בנתונים')
}

/* ---------- בדיקות מבניות: מפתחות תשובה ----------
   כל תשובה שמקורה בהדגשה (pptx-highlight) חייבת להיות בדיוק מה שמודגש
   בשקף שלה, וכל מפתח תשובה שפוצל מן הטקסט חייב להתאים לשורת המקור. */
const structural = []
const fail = (msg) => structural.push(msg)
const plain = (s) => squash(s).replace(/^[○•]\s+/, '')

// טענות לפי שקף: כל מה שהנתונים קובעים כנכון לפי ההדגשה
const claims = {}
const claim = (slide, text) => (claims[slide] ??= []).push(plain(text))
const asList = (c) => (Array.isArray(c) ? c : [c])

const allScreens = [...ch1, ...ch2, ...ch3, ...ch4]
for (const s of allScreens) {
  if (s.answerSource === 'pptx-highlight' && s.options) asList(s.correct).forEach((i) => claim(s.slide, s.options[i]))
  for (const step of s.steps ?? []) {
    if (step.answerSource !== 'pptx-highlight') continue
    const list = step.notes ?? step.options
    asList(step.correct).forEach((i) => claim(step.slide, list[i]))
  }
}

for (const [slide, texts] of Object.entries(claims)) {
  const marked = source.slides[slide - 1].highlighted.map(plain)
  const a = [...texts].sort().join(' | ')
  const b = [...marked].sort().join(' | ')
  if (a !== b) fail(`[${slide}] התשובות בנתונים אינן ההדגשה שבקובץ:\n        נתונים: ${a}\n        קובץ:   ${b}`)
}

// משוב שנוקב בשלב (שקפים 20–23): התשובה היא השלב שהמשוב מזכיר
const STAGE_IN_FEEDBACK = {
  'תכנון והכוונה': 'התכנון וההכוונה',
  איסוף: 'האיסוף',
  'מחקר והערכה': 'המחקר וההערכה',
  'הפצה והנגשה': 'ההפצה וההנגשה',
}
/* סתירה ידועה ומתועדת: בשקף 23 ההדגשה בקובץ על "תכנון והכוונה", והמשוב
   שבתמלול נוקב ב"מחקר והערכה". התשובה בנתונים היא של המשוב. */
const KNOWN_CONFLICTS = { 23: 'תכנון והכוונה' }
const conflicts = []
for (const s of allScreens) {
  for (const step of s.steps ?? []) {
    if (step.answerSource !== 'feedback') continue
    const stage = step.options[step.correct]
    if (!step.feedback.join(' ').includes(`זהו שלב ${STAGE_IN_FEEDBACK[stage]}`))
      fail(`[${step.slide}] המשוב אינו נוקב בשלב "${stage}"`)
    const marked = source.slides[step.slide - 1].highlighted.map(plain)
    if (marked.length && !marked.includes(stage)) {
      if (KNOWN_CONFLICTS[step.slide] === marked[0]) conflicts.push(`[${step.slide}] הדגשה בקובץ: "${marked[0]}" · משוב בתמלול: "${stage}"`)
      else fail(`[${step.slide}] ההדגשה בקובץ ("${marked.join(', ')}") אינה השלב שבמשוב ("${stage}")`)
    }
  }
}
if (conflicts.length) {
  console.log('\nסתירות ידועות בין המקורות (מתועדות בנתונים ובדוח):')
  conflicts.forEach((c) => console.log('  ! ' + c))
}

// שקף 47: המספר שבכל שורת מאגר הוא המקום; 10 המקומות שבטקסט מקבלים את
// המילים 1–5 ו-7–11 לפי הסדר (מקום 6, "מכ״ם", אינו בטקסט)
{
  const s = ch2.find((x) => x.kind === 'wordFill')
  const blanks = s.lines.join(' ').split('______').length - 1
  if (blanks !== s.answers.length) fail(`[46] ${blanks} מקומות חסרים בטקסט, ${s.answers.length} תשובות`)
  for (const b of s.bank) {
    const m = /^(.*\S)\s*[-–]\s*(\d+)\s*$/.exec(b.source)
    if (!m || m[1] !== b.word || +m[2] !== b.place) fail(`[47] שורת המאגר "${b.source}" אינה תואמת ל-${b.word}/${b.place}`)
    if (!source.slides[46].paragraphs.map(squash).includes(squash(b.source))) fail(`[47] "${b.source}" אינה שורה בשקף`)
  }
  const byPlace = [...s.bank].sort((x, y) => x.place - y.place).filter((x) => x.place !== 6).map((x) => x.word)
  if (byPlace.join('|') !== s.answers.join('|')) fail('[47] סדר התשובות אינו סדר המספרים שבמאגר')
}

// שקף 75: השם והמספר שבכל שורת תחום
{
  const step = ch3.flatMap((x) => x.steps ?? []).find((x) => x.type === 'match')
  for (const f of step.fields) {
    const m = /^(.*\S)\s*-\s*(\d+)\s*$/.exec(f.source)
    if (!m || m[1] !== f.name || +m[2] !== f.answer) fail(`[75] "${f.source}" אינה תואמת ל-${f.name}/${f.answer}`)
  }
}

// שקף 85: כל טענה היא שורה בשקף, והתשובה היא מה שכתוב לצדה
{
  const s = ch4.find((x) => x.kind === 'trueFalse')
  const paras = source.slides[84].paragraphs.map(squash)
  for (const st of s.statements) {
    const p = paras.find((x) => x.includes(squash(st.text)))
    if (!p) fail(`[85] הטענה אינה בשקף: ${st.text}`)
    else if (/לא נכון/.test(p) !== !st.answer) fail(`[85] התשובה אינה תואמת לשורה: ${p}`)
  }
}

// שקף 86: כל משפט הוא שורה בשקף (בלי המקום החסר), והתשובה היא המילה
// המודגשת שמספרה כמספר המשפט
{
  const s = ch4.find((x) => x.kind === 'sentenceFill')
  const paras = source.slides[85].paragraphs.map(squash)
  for (const st of s.sentences) {
    const p = paras.find((x) => x.startsWith(st.number))
    const rest = (p ?? '').replace('________', '').replace(/\s+/g, ' ')
    const want = `${st.number} ${st.before} ${st.after}`.replace(/\s+/g, ' ')
    if (!p || bare(rest) !== bare(want)) fail(`[86] המשפט ${st.number} אינו תואם לשורה בשקף`)
  }
  const marked = source.slides[85].highlighted.join('').split(/,\s*/).map(squash).filter(Boolean)
  for (const st of s.sentences) {
    const n = parseInt(st.number, 10)
    if (!marked.includes(`${st.answer}${n}`)) fail(`[86] "${st.answer}" אינה המילה המודגשת למשפט ${n}`)
  }
  const words = s.bankLine.replace(/\.$/, '').split(/,\s*/).map((w) => w.replace(/\d+$/, ''))
  if (words.join('|') !== s.bank.join('|')) fail('[86] מחסן המילים אינו שורת המחסן שבשקף')
}

console.log(`\nמפתחות תשובה: ${structural.length ? '✗ ' + structural.length + ' בעיות' : '✓ כל התשובות תואמות למקור'}`)
structural.forEach((m) => console.log('  · ' + m))
problems += structural.length

const unmapped = []
const removed = []
let mapped = 0
for (let n = 1; n <= source.slides.length; n++) {
  if (covered.has(n)) mapped++
  else if (REMOVED_SLIDES[n]) removed.push(n)
  else unmapped.push(n)
}
console.log(
  `\nמיפוי: ${mapped}/${source.slides.length} שקפים ממופים למסכים` +
    (removed.length === 1 ? ', שקף אחד הוסר במכוון' : removed.length ? `, ${removed.length} הוסרו במכוון` : ''),
)
for (const n of removed) console.log(`  − [${n}] ${REMOVED_SLIDES[n]}`)
if (unmapped.length) {
  problems += unmapped.length
  console.log('  ✗ שקפים שאינם ממופים: ' + unmapped.join(', '))
}

process.exitCode = problems ? 1 : 0
