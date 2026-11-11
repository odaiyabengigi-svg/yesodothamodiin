import { useEffect } from 'react'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import useDocumentTitle from '../../../hooks/useDocumentTitle'
import { motifs } from '../../../data/backgrounds'
import WarningLayout from '../components/WarningLayout'
import { ChapterEnd, ChapterHero } from '../components/chrome'
import { chapters, COURSE_TITLE } from '../data/course'
import { markSeen } from '../progress/progress'
import { warningRoutes } from '../routes'
import { ui } from '../data/ui'
import Chapter1, { meta as meta1 } from '../chapters/Chapter1'
import Chapter2, { meta as meta2 } from '../chapters/Chapter2'
import Chapter3, { meta as meta3 } from '../chapters/Chapter3'
/* מסך הפתיחה של פרק 1 — תמונה משלו (מגדל תצפית ושיירה מסומנת); כרטיס
   הפרק בעמוד הלומדה ממשיך להשתמש ב-chapter-1.webp */
import chapter1Hero from '../assets/intro-hero.webp'
import chapter2Hero from '../assets/chapter-2.webp'
import chapter3Hero from '../assets/chapter-3.webp'
import '../styles/warning.css'
import '../styles/c1-hero.css'

/* לכל פרק: גוף הפרק (Body), ו-meta — נתוני מסך הפתיחה, נושאי התפריט
   (topics) והתרגולים הנדרשים להשלמה (exercises). מעטפת העמוד אחת לכולם. */
const PAGES = {
  introduction: { Body: Chapter1, meta: meta1, image: chapter1Hero, motif: 0 },
  foundations: { Body: Chapter2, meta: meta2, image: chapter2Hero, motif: 3 },
  research: { Body: Chapter3, meta: meta3, image: chapter3Hero, motif: 2 },
}

/* מקטע נחשב "נצפה" כשלפחות חמישית ממנו הייתה בחלון */
function useSeenTracking(n) {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) markSeen(n, e.target.dataset.section)
      },
      { threshold: 0.2 },
    )
    document.querySelectorAll('.wrn [data-section]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [n])
}

/* כניסה ישירה עם עוגן (‎/warning-package/research#c3-process): הפרק נטען
   בנפרד, ולכן הגלילה אל המקטע נעשית כאן, אחרי שהוא קיים */
function useInitialHash() {
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(hash.slice(1))
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }))
    // רק בכניסה לעמוד
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

export default function WarningChapterPage() {
  const { slug } = useParams()
  const chapter = chapters.find((c) => c.slug === slug)
  const page = PAGES[slug]

  useDocumentTitle(chapter ? `${COURSE_TITLE} — ${ui.chapterLabel(chapter.n)}: ${chapter.title}` : COURSE_TITLE)
  useSeenTracking(chapter?.n)
  useInitialHash()

  if (!chapter || !page) return <Navigate to={warningRoutes.home} replace />

  const { Body, meta } = page
  return (
    <main id="main" key={slug} dir="rtl" className={`wrn wrn-chapter wrn-c${chapter.n} hasMotif`} style={{ '--page-motif': `url("${motifs[page.motif]}")` }}>
      <ChapterHero id={`c${chapter.n}-hero`} slide={meta.hero.slide} kicker={meta.hero.kicker} title={meta.hero.title} image={page.image} scrollTo={meta.first ?? meta.topics[0].id} />
      <WarningLayout chapter={chapter} topics={meta.topics}>
        <Body />
        <ChapterEnd chapter={chapter} exercises={meta.exercises} />
      </WarningLayout>
    </main>
  )
}
