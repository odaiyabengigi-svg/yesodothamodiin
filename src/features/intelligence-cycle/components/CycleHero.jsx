import CycleDiagram from './CycleDiagram'
import { CycleIndicator } from './ChapterCard'
import { CLASSIFICATION } from '../data/course'

/**
 * מסך הפתיחה של פרק — שקף הכותרת של הלומדה (1, 33, 48, 77).
 *
 * הטקסט הוא שתי שורות השקף: "מארז מעגל המודיעין – לומדה N" ושם הפרק,
 * ומעליהן סימון הסיווג. לצד הטקסט תרשים מעגל המודיעין, והשלב שבו עוסק
 * הפרק מודגש בו (בפרק 1 — המעגל כולו).
 *
 * image — תמונת רקע לפרק: התמונה ממלאת את המסך במקום התרשים, והטקסט
 * יושב מעליה בצד ימין. קישוט בלבד (alt ריק) — שם הפרק כתוב בכותרת.
 *   image.layers — שמות שכבות שמוצגים כטקסט חי ליד השכבות שבתמונה
 *   (פרק 2). x/y הם מיקום הקצה של כל שכבה, באחוזים מן התמונה.
 *   image.cycle — סמן מעגל קטן מתחת לכותרת, ובו השלב של הפרק מודגש.
 * scrollTo — מזהה המסך הראשון אחרי הפתיחה: חץ גלילה בתחתית המסך.
 */
export default function CycleHero({ chapter, slide, id, image, scrollTo }) {
  const layered = Boolean(image?.layers)
  const variant = !image ? '' : layered ? ' icy-hero--layers' : ' icy-hero--image'
  return (
    <section className={`icy-hero${variant}`} id={id} data-source-slide={slide} aria-labelledby={`${id}-title`}>
      {layered ? (
        <>
          {/* התמונה ושמות השכבות בתיבה אחת בגודל של cover: השמות נשארים
              צמודים לשכבות בכל גודל מסך */}
          <div className="icy-hero__scene">
            <div className="icy-hero__sceneArt">
              <img
                className="icy-hero__sceneImg"
                src={image.src}
                alt=""
                width={image.width}
                height={image.height}
                loading="eager"
                decoding="async"
                fetchpriority="high"
              />
              <ul className="icy-hero__layers" aria-label="שכבות האיסוף">
                {image.layers.map((layer) => (
                  <li key={layer.label} className="icy-hero__layer" style={{ left: `${layer.x}%`, top: `${layer.y}%` }}>
                    {layer.label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <span className="icy-hero__shade" aria-hidden="true" />
        </>
      ) : image ? (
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
          {image?.cycle ? (
            <span className="icy-hero__cycle">
              <CycleIndicator stage={chapter.stage} />
            </span>
          ) : null}
        </div>
        {image ? null : (
          <div className="icy-hero__art">
            <CycleDiagram tone="dark" highlight={chapter.stage} />
          </div>
        )}
      </div>
      {scrollTo ? (
        <div className="icy-hero__scroll">
          <a className="icy-hero__scrollLink" href={`#${scrollTo}`} aria-label="גלילה לתוכן הפרק">
            <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
              <path d="M6 6.5l6 6 6-6" />
              <path d="M6 12.5l6 6 6-6" />
            </svg>
          </a>
        </div>
      ) : null}
    </section>
  )
}
