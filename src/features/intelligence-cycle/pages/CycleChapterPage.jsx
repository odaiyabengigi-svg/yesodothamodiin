import { useEffect } from 'react'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import ChapterLayout from '../../../components/ChapterLayout/ChapterLayout'
import useDocumentTitle from '../../../hooks/useDocumentTitle'
import { motifs } from '../../../data/backgrounds'
import CycleHero from '../components/CycleHero'
import { isolate } from '../components/Bidi'
import ChapterEnd from '../components/ChapterEnd'
import ScreenRenderer from '../screens/ScreenRenderer'
import CollectionBody, { StationsBar } from '../screens/CollectionJourney'
import ResearchBody from '../screens/ResearchJourney'
import { STATIONS as COLLECTION_STATIONS } from '../data/collection-journey'
import { STATIONS as RESEARCH_STATIONS } from '../data/research-journey'
import { chapters, COURSE_TITLE } from '../data/course'
import { screens as chapter1 } from '../data/chapter-1.js'
import { screens as chapter2 } from '../data/chapter-2.js'
import { screens as chapter3 } from '../data/chapter-3.js'
import { screens as chapter4 } from '../data/chapter-4.js'
import { markSeen, useProgress } from '../progress/progress'
import { cycleRoutes } from '../routes'
import { ui } from '../data/ui'
import { SIMULATOR_AFTER, simulatorScreen } from '../data/simulator'
import chapter1Hero from '../assets/chapter-1-hero.webp'
import chapter2Hero from '../assets/chapter-2-hero.webp'
import chapter3Hero from '../assets/chapter-3-hero.webp'
import chapter4Hero from '../assets/chapter-4-hero.webp'
import '../styles/cycle.css'

const SCREENS = { 1: chapter1, 2: chapter2, 3: chapter3, 4: chapter4 }

/* פרקי ה"מסע" — תחנות ספורות בתפריט במקום רשימת כל המקטעים, וגוף משלהם:
   פרק 2 (מסע איסוף) ופרק 3 (לומדה רציפה של מחקר). הטקסט — מקובצי הפרקים */
const JOURNEYS = {
  2: { stations: COLLECTION_STATIONS, Body: CollectionBody, className: 'icy-ch2' },
  3: { stations: RESEARCH_STATIONS, Body: ResearchBody, className: 'icy-ch3' },
}

/* תמונת הרקע של מסך הפתיחה, לפרק שיש לו תמונה (מקור: src/assets/images/
   "מעגל המודיעין תמונה 1.png", ב-webp באותן מידות). שאר הפרקים — התרשים */
const HERO_IMAGES = {
  1: { src: chapter1Hero, width: 1672, height: 941 },
  /* פרק 2 (מקור: "Floating Sensor Layers Over Coastal Mountains.png"): ארבע
     השכבות שבתמונה, מלמעלה למטה — שמותיהן כטקסט חי ליד הקצה של כל שכבה,
     באחוזים מן התמונה. השמות אינם מן השקף, ולכן הם כאן ולא בנתוני הפרק */
  2: {
    src: chapter2Hero,
    width: 1672,
    height: 941,
    layers: [
      { label: 'מקורות פתוחים', x: 55.4, y: 20.6 },
      { label: 'צילום אווירי', x: 55.4, y: 31.6 },
      { label: 'איסוף אותות', x: 55.0, y: 41.8 },
      { label: 'דימות לווייני', x: 54.4, y: 53.2 },
    ],
  },
  /* פרק 3 (מקור: "research-knowledge-hero.png"): סביבת ניתוח — תצלום,
     גרפים ושכבות מידע מעל מפה, בצד שמאל; הצד הימני כהה ונקי לכותרת.
     המשפט אינו מן השקף, ולכן הוא כאן ולא בנתוני הפרק */
  3: {
    src: chapter3Hero,
    width: 1774,
    height: 887,
    tone: 'research',
    titleLines: ['מאמצי המחקר', 'ויצירת ידע'],
    tagline: 'כיצד הופכים מידע שנאסף להבנה מודיעינית ולידע שתומך בקבלת החלטות.',
  },
  /* פרק 4 (מקור: "מעגל המודיעין - פרק 4 hero.png"): אנטנה שמשדרת שכבות
     מידע החוצה — מפות, גרפים ותצלום — אל יעדים שונים, בצד שמאל; הצד הימני
     כהה ונקי לכותרת. אותו וריאנט קולנועי של פרק 3. המשפט אינו מן השקף,
     ולכן הוא כאן ולא בנתוני הפרק */
  4: {
    src: chapter4Hero,
    width: 1783,
    height: 882,
    tone: 'research',
    titleLines: ['מאמץ הפצה', 'והנגשה'],
    tagline: 'כיצד הידע המודיעיני מגיע בזמן, בצורה הנכונה, אל מי שצריך אותו.',
  },
}

/* בכל מסכי הפתיחה — חץ גלילה אחד אל המסך הראשון של הפרק (אותו רכיב, CycleHero) */
const HERO_SCROLL = new Set([1, 2, 3, 4])

/* גיליון הרקע של כל פרק — מתוך ארבעת גיליונות הרקע של האתר, כל פרק
   בגיליון אחר */
const MOTIF = { 1: 2, 2: 0, 3: 3, 4: 1 }

/* מסכים שנוספו ללומדה ואינם שקפים מן המקור — כל אחד נכנס מיד אחרי מסך
   המקור שב-after. הם אינם בקובצי הפרקים, ולכן בדיקת התוכן מול ה-PPTX
   (check-content.mjs) וספירת המסכים שבמסך הפרקים אינן מושפעות מהם. */
const ADDITIONS = { 1: [{ after: SIMULATOR_AFTER, screen: simulatorScreen }] }

function withAdditions(n, list) {
  const additions = ADDITIONS[n] ?? []
  return list.flatMap((s) => [s, ...additions.filter((a) => a.after === s.id).map((a) => a.screen)])
}

/* מסך נחשב "נצפה" כשלפחות שליש ממנו היה בחלון */
function useSeenTracking(chapter) {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) markSeen(chapter, e.target.dataset.screen)
        }
      },
      { threshold: 0.33 },
    )
    document.querySelectorAll('.icy [data-screen]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [chapter])
}

/* כניסה עם עוגן (‎/intelligence-cycle/1#icy1-s05): הפרק נטען בנפרד, ולכן
   המקטע עדיין לא היה קיים כשהניתוב טיפל בעוגן — הגלילה נעשית כאן */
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

export default function CycleChapterPage() {
  const { chapter } = useParams()
  const n = Number(chapter)
  const meta = chapters.find((c) => c.n === n)
  const screens = SCREENS[n] ?? []
  const progress = useProgress()

  useDocumentTitle(meta ? `${COURSE_TITLE} — ${ui.chapterLabel(n)}: ${meta.title}` : COURSE_TITLE)
  useSeenTracking(n)
  useInitialHash()

  if (!meta) return <Navigate to={cycleRoutes.home} replace />

  const [hero, ...sourceBody] = screens
  const body = withAdditions(n, sourceBody)
  const journey = JOURNEYS[n]
  const nav = journey
    ? journey.stations.map((s) => ({ id: s.id, label: s.label }))
    : body.filter((s) => s.nav).map((s) => ({ id: s.id, label: isolate(s.display ?? s.nav) }))
  const next = chapters.find((c) => c.n === n + 1)
  const locked = !next && !progress.exercises['icy4-s86']?.done

  return (
    <main
      id="main"
      key={n}
      dir="rtl"
      className={`chapterPage hasMotif icy${journey ? ` icy-journey ${journey.className}` : ''}`}
      style={{ '--page-motif': `url("${motifs[MOTIF[n]]}")` }}
    >
      <CycleHero
        chapter={meta}
        slide={hero.slide}
        id={hero.id}
        image={HERO_IMAGES[n]}
        scrollTo={HERO_SCROLL.has(n) ? body[0]?.id : undefined}
      />
      <ChapterLayout sections={nav} label={ui.navLabel}>
        {journey ? (
          <>
            <StationsBar stations={journey.stations} />
            <journey.Body screens={body} />
          </>
        ) : (
          body.map((s) => <ScreenRenderer key={s.id} screen={s} />)
        )}
        <ChapterEnd next={next} locked={locked} />
      </ChapterLayout>
    </main>
  )
}
