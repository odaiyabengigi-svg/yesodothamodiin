import ChapterLayout from '../components/ChapterLayout/ChapterLayout'
import ChapterCover from '../sections/ChapterCover'
import coverImage from '../assets/images/תמונה פרק 2.png'
import NextChapter from '../components/NextChapter/NextChapter'
import useDocumentTitle from '../hooks/useDocumentTitle'
import { motifStyle } from '../data/backgrounds'
import VideoSection from '../sections/VideoSection'

import StationIntro from '../sections/chapter2/StationIntro'
import StationLevels from '../sections/chapter2/StationLevels'
import StationNational from '../sections/chapter2/StationNational'
import StationOfficer from '../sections/chapter2/StationOfficer'
import StationStrategic from '../sections/chapter2/StationStrategic'
import StationForce from '../sections/chapter2/StationForce'
import StationResearch from '../sections/chapter2/StationResearch'
import StationExam from '../sections/chapter2/StationExam'
import StationCompare from '../sections/chapter2/StationCompare'

import {
  chapter2Meta,
  chapterCover,
  forceVideo,
  intro,
  nextChapter,
  stations,
  video,
} from '../data/chapter2'

/* עמוד פרק 2 — "המודיעין הלאומי והמודיעין האסטרטגי".
   סדר המקטעים הוא סדר 18 השקופיות שבקובץ המקור
   (תמלול_רמות_ותכליות_המודיעין.pdf), ובתוכו שני מסכי סרטון שאינם
   שקופיות בקובץ:

     1      כותרת הלומדה                       ChapterCover
     2–3    הקדמה · מה נלמד?                    StationIntro
     4      רמות המודיעין                       StationLevels
     5–6    מודיעין לאומי                       StationNational
     —      סרטון                              VideoSection
     7      בין מודיעין לקברניט- תרגול           StationOfficer
     8–9    מודיעין אסטרטגי                     StationStrategic
     —      מודיעין לבניין כוח – סרטון           VideoSection
     10     מודיעין לבניין כוח- תרגול            StationForce
     11     המחקר האסטרטגי                      StationResearch
     12–16  מבחן סיכום                          StationExam
     17–18  סיכום · הטבלה המסכמת                StationCompare */
export default function Chapter2Page() {
  useDocumentTitle('יסודות המודיעין — פרק 2: מודיעין לאומי ואסטרטגי')

  return (
    <>
      <main id="main" className="chapterPage hasMotif ch2Page" style={motifStyle('ch2')}>
        <ChapterCover
          image={coverImage}
          eyebrow={chapterCover.eyebrow}
          title={chapter2Meta.title}
          tagline={chapter2Meta.tagline}
          step={chapterCover.step}
          scrollLabel={chapterCover.scrollLabel}
          nextId={intro.id}
          titleId="ch2-cover-title"
        />
        <ChapterLayout sections={stations} label="ניווט בין תחנות פרק 2">
          <StationIntro />
          <StationLevels />
          <StationNational />
          <VideoSection video={video} heading={video.title} />
          <StationOfficer />
          <StationStrategic />
          <VideoSection video={forceVideo} heading={forceVideo.title} />
          <StationForce />
          <StationResearch />
          <StationExam />
          <StationCompare />
          <NextChapter {...nextChapter} />
        </ChapterLayout>
      </main>
    </>
  )
}
