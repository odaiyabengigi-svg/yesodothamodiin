import CycleDiagram from './CycleDiagram'
import { CLASSIFICATION } from '../data/course'

/**
 * מסך הפתיחה של פרק — שקף הכותרת של הלומדה (1, 33, 48, 77).
 *
 * הטקסט הוא שתי שורות השקף: "מארז מעגל המודיעין – לומדה N" ושם הפרק,
 * ומעליהן סימון הסיווג. אין כאן מספור מסכים, הנחיית גלילה או חץ —
 * אינם במקור. לצד הטקסט תרשים מעגל המודיעין, והשלב שבו עוסק הפרק
 * מודגש בו (בפרק 1 — המעגל כולו).
 *
 * image — תמונת רקע לפרק (כרגע פרק 1 בלבד): התמונה ממלאת את המסך במקום
 * התרשים, והטקסט יושב מעליה בצד ימין. קישוט בלבד (alt ריק) — שם הפרק
 * כתוב בכותרת.
 */
export default function CycleHero({ chapter, slide, id, image }) {
  return (
    <section
      className={`icy-hero${image ? ' icy-hero--image' : ''}`}
      id={id}
      data-source-slide={slide}
      aria-labelledby={`${id}-title`}
    >
      {image ? (
        <>
          <img
            className="icy-hero__bg"
            src={image.src}
            alt=""
            width={image.width}
            height={image.height}
            loading="eager"
            decoding="async"
            fetchpriority="high"
          />
          <span className="icy-hero__shade" aria-hidden="true" />
        </>
      ) : null}
      <div className="icy-hero__inner">
        <p className="icy-hero__class">{CLASSIFICATION}</p>
        <div className="icy-hero__text">
          <p className="icy-hero__kicker">{chapter.kicker}</p>
          <h1 className="icy-hero__title" id={`${id}-title`}>
            {chapter.title}
          </h1>
          <span className="icy-hero__rule" aria-hidden="true" />
        </div>
        {image ? null : (
          <div className="icy-hero__art">
            <CycleDiagram tone="dark" highlight={chapter.stage} />
          </div>
        )}
      </div>
    </section>
  )
}
