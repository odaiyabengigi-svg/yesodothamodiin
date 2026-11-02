// יוצר את intelligence-cycle-content-manifest.json מתוך קובצי הנתונים —
// רשומה לכל אחד מ-86 שקפי המקור: פרק, כותרת, סוג מסך, טקסט, מדיה,
// אינטראקציה, אפשרויות, תשובה נכונה, משוב וסטטוס. שקף שהוסר במכוון
// (REMOVED_SLIDES) נרשם בסטטוס removed, עם הסיבה.
//
//   node src/features/intelligence-cycle/qa/build-manifest.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { screens as ch1 } from '../data/chapter-1.js'
import { screens as ch2 } from '../data/chapter-2.js'
import { screens as ch3 } from '../data/chapter-3.js'
import { screens as ch4 } from '../data/chapter-4.js'
import { chapters } from '../data/course.js'
import { REMOVED_SLIDES } from './removed-slides.mjs'

/* קובצי המקור של התמונות, לפי מפתח (data/media.js מייבא את הקבצים עצמם,
   ולכן אינו נטען כאן מחוץ ל-Vite) */
const media = {
  slide28: { file: 'ppt/media/image2.gif' },
  slide32: { file: 'ppt/media/image3.png' },
}

const source = JSON.parse(readFileSync(new URL('./source-pptx-text.json', import.meta.url), 'utf8'))
const byChapter = { 1: ch1, 2: ch2, 3: ch3, 4: ch4 }

const INTERACTION = {
  choice: 'single-choice',
  reflect: 'multiple-choice',
  notesQuiz: 'multiple-choice',
  quizSteps: 'single-choice',
  exam: 'single-choice',
  match: 'drag-and-drop-match',
  trueFalse: 'true-false',
  classify: 'classification',
  wordFill: 'drag-and-drop-fill',
  sentenceFill: 'drag-and-drop-fill',
  passage: 'single-choice',
  reveal: 'single-choice-image-reveal',
  video: 'video',
  videos: 'video',
}

const SCREEN_TYPE = {
  hero: 'opening',
  video: 'video',
  videos: 'video',
  content: 'explanation',
  learn: 'what-we-learn',
  statement: 'statement',
  didYouKnow: 'did-you-know',
  challenges: 'explanation',
  machine: 'explanation',
  sourceType: 'explanation',
  method: 'comparison',
  components: 'explanation',
  dikw: 'explanation',
  reasons: 'explanation',
  approach: 'explanation',
  table: 'comparison-table',
  definitions: 'explanation',
  summary: 'summary',
  empty: 'empty',
  choice: 'quiz',
  reflect: 'quiz',
  notesQuiz: 'quiz',
  quizSteps: 'quiz',
  exam: 'quiz',
  trueFalse: 'quiz',
  classify: 'quiz',
  wordFill: 'quiz',
  sentenceFill: 'quiz',
  passage: 'quiz',
  reveal: 'quiz',
}

/* ממשק הנתונים לכל שקף: שלב (step) של מסך מקובץ, או המסך עצמו */
function partsFor(screen, n) {
  if (!screen.steps && !screen.groups) return screen
  const steps = (screen.steps ?? []).filter((s) => s.slide === n)
  const groups = (screen.groups ?? []).filter((g) => g.slide === n)
  return { steps, groups }
}

const MISSING_VIDEO = new Set()
const records = []
for (const ch of chapters) {
  for (let n = ch.slides[0]; n <= ch.slides[1]; n++) {
    const screen = byChapter[ch.n].find((s) => (s.slides ?? [s.slide]).includes(n))
    if (!screen) {
      if (!REMOVED_SLIDES[n]) throw new Error(`שקף ${n} אינו ממופה למסך`)
      records.push({
        sourceSlide: n,
        chapter: ch.n,
        chapterTitle: ch.title,
        screenId: null,
        title: null,
        screenType: null,
        text: source.slides[n - 1].paragraphs.filter((p) => p.trim() && p !== '- בלמ"ס -'),
        media: [],
        interaction: null,
        options: [],
        correctAnswer: null,
        answerSource: null,
        feedback: null,
        classification: '- בלמ"ס -',
        status: 'removed',
        note: REMOVED_SLIDES[n],
      })
      continue
    }
    const part = partsFor(screen, n)
    const answers = []
    const feedback = []
    const options = []
    for (const st of part.steps ?? []) {
      const list = st.notes ?? st.options
      if (list) options.push(list)
      if (st.correct != null) answers.push(Array.isArray(st.correct) ? st.correct.map((i) => list[i]) : list?.[st.correct])
      if (st.fields) answers.push(st.fields.map((f) => `${f.name} ← ${f.answer}`))
      if (st.feedback) feedback.push(...st.feedback)
    }
    for (const g of part.groups ?? []) {
      for (const q of g.questions) {
        options.push(q.options)
        answers.push(q.options[q.correct])
        feedback.push(q.feedback)
      }
    }
    if (screen.options && screen.slide === n) {
      options.push(screen.options)
      answers.push(Array.isArray(screen.correct) ? screen.correct.map((i) => screen.options[i]) : screen.options[screen.correct])
    }
    if (screen.statements && screen.slide === n) answers.push(screen.statements.map((s) => `${s.text} — ${s.answer ? 'נכון' : 'לא נכון'}`))
    if (screen.sentences && screen.slide === n) answers.push(screen.sentences.map((s) => `${s.number} ${s.answer}`))
    if (screen.kind === 'wordFill' && n === 47) answers.push(screen.answers)
    if (screen.kind === 'classify') answers.push(screen.answers)

    const mediaList = []
    if (screen.image && (screen.slide === n || (screen.kind === 'reveal' && n === 25)))
      mediaList.push({ type: 'image', file: media[screen.image.key].file, status: 'embedded' })
    if (screen.video && screen.slide === n) {
      mediaList.push({ type: 'video', name: screen.video, status: 'missing-placeholder' })
      MISSING_VIDEO.add(`${n}: ${screen.video}`)
    }
    if (screen.videos && screen.slide === n)
      for (const v of screen.videos) {
        mediaList.push({ type: 'video', name: v, status: 'missing-placeholder', note: 'בשקף קישור חיצוני (Google Docs) בלבד' })
        MISSING_VIDEO.add(`${n}: ${v}`)
      }
    if (screen.kind === 'passage' && n >= 19) mediaList.push({ type: 'audio', name: 'קטע קולי', status: 'missing-placeholder' })

    const title =
      screen.kind === 'hero'
        ? ch.title
        : (part.steps?.[0]?.label ?? part.steps?.[0]?.title ?? part.groups?.[0]?.stage ?? screen.title ?? screen.a11yLabel ?? null)

    records.push({
      sourceSlide: n,
      chapter: ch.n,
      chapterTitle: ch.title,
      screenId: screen.id,
      title,
      screenType: SCREEN_TYPE[screen.kind] ?? screen.kind,
      text: source.slides[n - 1].paragraphs.filter((p) => p.trim() && p !== '- בלמ"ס -'),
      media: mediaList,
      interaction: INTERACTION[part.steps?.find((s) => s.type)?.type] ?? INTERACTION[screen.kind] ?? null,
      options,
      correctAnswer: answers.length ? answers : null,
      answerSource:
        (part.steps ?? []).map((s) => s.answerSource).filter(Boolean)[0] ?? screen.answerSource ?? (part.groups?.length ? 'transcript' : null),
      feedback: feedback.length ? feedback : null,
      classification: '- בלמ"ס -',
      status: 'implemented',
    })
  }
}

const out = {
  course: 'מעגל המודיעין',
  sources: {
    text: 'התמלול (מקור האמת לטקסט, לסדר ולניסוחים); המשך שקף 84 ושקפים 85–86 — מן ה-PPTX, כי התמלול נקטע',
    visual: 'מארז מעגל המודיעין מפוצח חדש.pptx',
  },
  generatedBy: 'src/features/intelligence-cycle/qa/build-manifest.mjs',
  totals: {
    slides: records.length,
    implemented: records.filter((r) => r.status === 'implemented').length,
    removed: records.filter((r) => r.status === 'removed').length,
    perChapter: Object.fromEntries(chapters.map((c) => [c.n, records.filter((r) => r.chapter === c.n).length])),
  },
  missingMedia: [...MISSING_VIDEO],
  slides: records,
}
writeFileSync(new URL('../intelligence-cycle-content-manifest.json', import.meta.url), JSON.stringify(out, null, 2) + '\n')
console.log(`manifest: ${records.length} slides, ${out.missingMedia.length} missing videos`)
