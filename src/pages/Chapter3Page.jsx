import ChapterLayout from '../components/ChapterLayout/ChapterLayout'
import ChapterCover from '../sections/ChapterCover'
import coverImage from '../assets/images/תמונה פרק 3.png'
import NextChapter from '../components/NextChapter/NextChapter'
import useDocumentTitle from '../hooks/useDocumentTitle'
import { motifStyle } from '../data/backgrounds'
import '../styles/chapter3-rtl.css'

import S1Opener from '../sections/chapter3/S1Opener'
import S2Levels from '../sections/chapter3/S2Levels'
import S3Operational from '../sections/chapter3/S3Operational'
import S4Context from '../sections/chapter3/S4Context'
import S5Design from '../sections/chapter3/S5Design'
import S6Tactical from '../sections/chapter3/S6Tactical'
import S7Lohamam from '../sections/chapter3/S7Lohamam'
import S8Environments from '../sections/chapter3/S8Environments'
import S9Research from '../sections/chapter3/S9Research'
import S10Targets from '../sections/chapter3/S10Targets'
import S11Relations from '../sections/chapter3/S11Relations'
import S12Summary from '../sections/chapter3/S12Summary'
import S13Exam from '../sections/chapter3/S13Exam'

import { chapter3Meta, chapterCover, nextChapter, opener, stations } from '../data/chapter3'

/* עמוד פרק 3 — "מודיעין אופרטיבי וטקטי".
   סדר המקטעים הוא סדר 26 העמודים שבקובץ המקור
   (תמלול_רמות_ותכליות_מודיעין_אופרטיבי_טקטי.pdf):

     1–2    כותרת הלומדה                              ChapterCover
     3–4    הקדמה · מה נלמד?                           S1Opener
     5      רמות המודיעין                              S2Levels
     6–7    מודיעין אופרטיבי                           S3Operational
     8–9    המערכה וההקשר הייחודי · תרגול              S4Context
     10–11  תפקיד המודיעין האופרטיבי בעיצוב המערכה    S5Design
     12–13  מודיעין מבצעי / טקטי                       S6Tactical
     14     לוחמ"מ                                     S7Lohamam
     15     בין סביבה אופרטיבית למבצעית- תרגול גרירה   S8Environments
     16     המחקר האופרטיבי                            S9Research
     17–18  מודיעין למטרות · תרגול                     S10Targets
     19     יחסי קמ"ן-מפקד באזורים המבצעיים            S11Relations
     20–24  מבחן סיכום                                 S13Exam
     25–26  סיכום · הטבלה המסכמת                       S12Summary */
export default function Chapter3Page() {
  useDocumentTitle('יסודות המודיעין — פרק 3: מודיעין אופרטיבי וטקטי')

  return (
    <>
      <main id="main" dir="rtl" className="chapterPage hasMotif ch3" style={motifStyle('ch3')}>
        <ChapterCover
          image={coverImage}
          eyebrow={chapterCover.eyebrow}
          title={chapter3Meta.title}
          tagline={chapter3Meta.subtitle}
          step={chapterCover.step}
          scrollLabel={chapterCover.scrollLabel}
          nextId={opener.id}
          titleId="ch3-cover-title"
          focus={{ narrow: '38% center', portrait: '30% center' }}
        />
        <ChapterLayout sections={stations} label="ניווט בין תחנות פרק 3">
          <S1Opener />
          <S2Levels />
          <S3Operational />
          <S4Context />
          <S5Design />
          <S6Tactical />
          <S7Lohamam />
          <S8Environments />
          <S9Research />
          <S10Targets />
          <S11Relations />
          <S13Exam />
          <S12Summary />
          <NextChapter {...nextChapter} />
        </ChapterLayout>
      </main>
    </>
  )
}
