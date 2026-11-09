import CycleDiagram from './CycleDiagram'

/**
 * מסך הפתיחה של פרק — שקף הכותרת של הלומדה (1, 33, 48, 77).
 *
 * הטקסט הוא שתי שורות השקף: "מארז מעגל המודיעין – לומדה N" ושם הפרק
 * (סימון הסיווג שבראש השקף אינו מוצג). לצד הטקסט תרשים מעגל המודיעין,
 * והשלב שבו עוסק הפרק מודגש בו (בפרק 1 — המעגל כולו).
 *
 * image — תמונת רקע לפרק: התמונה ממלאת את המסך במקום התרשים, והטקסט
 * יושב מעליה בצד ימין, בלי קו זהב מתחת לכותרת. קישוט בלבד (alt ריק) —
 * שם הפרק כתוב בכותרת.
 *   image.layers — שמות שכבות שמוצגים כטקסט חי ליד השכבות שבתמונה
 *   (פרק 2). x/y הם מיקום הקצה של כל שכבה, באחוזים מן התמונה. במסך הזה
 *   אין קו זהב מתחת לכותרת — הכותרת והשכבות לבדן.
 *   image.tone — שם וריאנט עיצובי נוסף של תמונת הרקע (מחלקה icy-hero--<tone>);
 *   'research' (פרק 3) — Hero קולנועי: הצללה כבדה יותר מימין, משפט משנה
 *   אחד מתחת לכותרת (בלי קו זהב), וכניסה עדינה של התמונה והכיתוב.
 *   image.titleLines — שבירת שם הפרק לשורות קבועות (תצוגה בלבד; הטקסט
 *   של הכותרת נשאר אותו טקסט). image.rule — קו זהב מתחת לכותרת גם עם
 *   תמונה. image.tagline — משפט משנה קצר מתחת לכותרת.
 * scrollTo — מזהה המסך הראשון אחרי הפתיחה: חץ גלילה אחד, גדול, בתחתית המסך.
 */
export default function CycleHero({ chapter, slide, id, image, scrollTo }) {
  const layered = Boolean(image?.layers)
  const variant = (!image ? '' : layered ? ' icy-hero--layers' : ' icy-hero--image') + (image?.tone ? ` icy-hero--${image.tone}` : '')
  const lines = image?.titleLines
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
        <div className="icy-hero__text">
          <p className="icy-hero__kicker">{chapter.kicker}</p>
          <h1 className="icy-hero__title" id={`${id}-title`}>
            {lines
              ? lines.map((line, i) => (
                  <span key={line} className="icy-hero__titleLine">
                    {line}
                    {i < lines.length - 1 ? ' ' : null}
                  </span>
                ))
              : chapter.title}
          </h1>
          {!image || image.rule ? <span className="icy-hero__rule" aria-hidden="true" /> : null}
          {image?.tagline ? <p className="icy-hero__tagline">{image.tagline}</p> : null}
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
              <path d="M5 9l7 7 7-7" />
            </svg>
          </a>
        </div>
      ) : null}
    </section>
  )
}
