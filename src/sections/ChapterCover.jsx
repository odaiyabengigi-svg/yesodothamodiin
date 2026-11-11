import ScrollIndicator from '../components/ScrollIndicator/ScrollIndicator'

import './ChapterCover.css'

/**
 * מסך הפתיחה של פרק: תצלום מלא מסך, ומעליו שם הפרק, קו הזהב, משפט
 * הפתיחה, סימון ההתקדמות וחץ גלילה — ותו לא. הכיתוב "פרק 1/2/3" שישב
 * מעל השם ירד; מספר הפרק נמסר בסימון ההתקדמות ("01 / 03"). תוכן הפרק
 * מתחיל במסך שאחריו. הכותרות הן טקסט HTML חי ולא חלק מהתמונה, לשם
 * קריאוּת, נגישות וחיפוש.
 *
 * אותו רכיב משמש את שלושת הפרקים; מה שמשתנה הוא ה-props.
 * focus קובע את נקודת החיתוך של התצלום ביחסי מסך שונים, כי בכל
 * תצלום הנושא יושב במקום אחר.
 */
export default function ChapterCover({
  image,
  title,
  tagline,
  step,
  scrollLabel,
  nextId,
  titleId = 'chapter-cover-title',
  focus = {},
}) {
  return (
    <section
      className="cover"
      id="chapter-cover"
      aria-labelledby={titleId}
      style={{
        '--cover-img': `url(${image})`,
        ...(focus.wide ? { '--cover-pos': focus.wide } : null),
        ...(focus.narrow ? { '--cover-pos-narrow': focus.narrow } : null),
        ...(focus.square ? { '--cover-pos-square': focus.square } : null),
        ...(focus.portrait ? { '--cover-pos-portrait': focus.portrait } : null),
      }}
    >
      <div className="cover__inner">
        <h1 className="cover__title" id={titleId}>
          {title}
        </h1>
        {/* קו הזהב הוא סימן ולא מפריד תוכן, ולכן span ולא hr */}
        <span className="cover__rule" aria-hidden="true" />
        <p className="cover__tagline">{tagline}</p>
      </div>

      {/* סימון ההתקדמות בקורס. ה-dir יושב על הספרות בלבד ולא על ה-p:
          על ה-p הוא היה הופך גם את ה-inline-start של המיקום, והסימון
          היה קופץ לצד שמאל של המסך. לקורא המסך נמסר משפט מלא. */}
      <p className="cover__step">
        <span className="sr-only">{`פרק ${step.current} מתוך ${step.total}`}</span>
        <span className="cover__stepDigits" dir="ltr" aria-hidden="true">
          <span className="cover__stepCurrent">{step.current}</span>
          {` / ${step.total}`}
        </span>
      </p>

      {/* רמז הגלילה הוא רכיב משותף לכל הלומדות; cover__down מוסיף לו רק
          את אנימציית הכניסה של המסך הזה */}
      <ScrollIndicator
        className="cover__down"
        targetId={nextId}
        label={scrollLabel}
        ariaLabel="גלילה לתוכן הפרק"
      />
    </section>
  )
}
