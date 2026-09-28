import ChapterLayout from '../components/ChapterLayout/ChapterLayout'
import coverImage from '../assets/images/תמונה מסך פתיחה מהו מודיעין.png'
import useDocumentTitle from '../hooks/useDocumentTitle'
import { motifStyle } from '../data/backgrounds'
import '../styles/chapter1.css'

import ChapterCover from '../sections/ChapterCover'
import ChapterIntro from '../sections/ChapterIntro'
import VideoSection from '../sections/VideoSection'
import Gate1 from '../sections/Gate1'
import KnowledgeLayers from '../sections/KnowledgeLayers'
import ApproachesSection from '../sections/ApproachesSection'
import AdjacentFields from '../sections/AdjacentFields'
import UniqueTraitsSection from '../sections/UniqueTraitsSection'
import Gate2 from '../sections/Gate2'
import WholeIntelligence from '../sections/WholeIntelligence'
import ByPurpose from '../sections/ByPurpose'
import ByLevel from '../sections/ByLevel'
import ByOutput from '../sections/ByOutput'
import CycleSection from '../sections/CycleSection'
import ByDomain from '../sections/ByDomain'
import QuizSection from '../sections/QuizSection'
import NextLesson from '../sections/NextLesson'

import { chapterCover, chapterOpening, railSections, videos } from '../data/chapter1'

/* עמוד פרק 1 — "מהו מודיעין?".
   סדר המקטעים הוא סדר 36 השקופיות שבקובץ המקור:

     1  מסך הפתיחה               ChapterCover
     2  הקדמה  ·  3 מה נלמד?      ChapterIntro
     4  סרטון "מהו מודיעין?"      VideoSection
     5  מודיעין כמערכת לומדת      Gate1
     6  בין ידיעה לבין הבנה  ·  7 בין מידע לידע   KnowledgeLayers
     8–9   גישות  ·  10–11 איך בוחרים גישה?       ApproachesSection
     12 גורמים נוספים            AdjacentFields
     13 מאפייני עבודת המודיעין   UniqueTraitsSection
     14 מה היה, מה קיים ומה יבוא?  ·  15 סרטון    Gate2
     16 המודיעין השלם            WholeIntelligence
     17 לפי ייעוד · 18–19 לפי רמה · 20 לפי תפוקה ·
     21 לפי תהליך · 22 לפי תחום
     23–35 תרגול מסכם            QuizSection
     36 קרדיטים                  (בפוטר של האתר)

   ‏VideoSection נמסר בלי purpose: ההקדמה היא שקופית 2 ויושבת לפני
   "מה נלמד?" (שקופית 3), ולכן היא אינה יכולה להיות בלוק שמעל הנגן. */
export default function ChapterPage() {
  useDocumentTitle('יסודות המודיעין — פרק 1: מהו מודיעין?')

  return (
    <>
      <main id="main" dir="rtl" className="chapterPage hasMotif ch1" style={motifStyle('ch1')}>
        <ChapterCover
          image={coverImage}
          eyebrow={chapterCover.eyebrow}
          title={chapterOpening.title}
          tagline={chapterCover.tagline}
          step={chapterCover.step}
          scrollLabel={chapterCover.scrollLabel}
          nextId="chapter-intro"
        />
        <ChapterLayout sections={railSections} label="ניווט בין מקטעי פרק 1">
          <ChapterIntro />
          <VideoSection video={videos.intro} heading="סרטון – מהו מודיעין?" />
          <Gate1 />
          <KnowledgeLayers />
          <ApproachesSection />
          <AdjacentFields />
          <UniqueTraitsSection />
          <Gate2 />
          <WholeIntelligence />
          <ByPurpose />
          <ByLevel />
          <ByOutput />
          <CycleSection />
          <ByDomain />
          <QuizSection />
          <NextLesson />
        </ChapterLayout>
      </main>
    </>
  )
}
