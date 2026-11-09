import { useEffect, useId, useRef, useState } from 'react'
import Screen, { ScreenHead } from '../components/Screen'
import { Term } from '../components/Text'
import { bidi } from '../components/Bidi'
import { markSeen } from '../progress/progress'
import ScreenRenderer from './ScreenRenderer'
import { VideoScreen } from './MediaScreens'
import { GROUP_TITLES, METHODS, PLAIN_VIDEOS, SOURCE_IMAGES, SOURCE_SCALE, STATIONS } from '../data/collection-journey'
import '../styles/collection.css'

/* פרק 2 — "מאמצי האיסוף" כמסע איסוף. אותם מסכים ואותו טקסט (chapter-2.js),
   בתצוגה אחרת: שלושת סוגי המקור הם רצף אחד שנפתח לפי בחירה, וארבע שיטות
   האיסוף הן "תחנת איסוף" עם לשוניות. שאר המסכים (סרטונים, שאלות, תרגול) —
   דרך ScreenRenderer. */

const tid = (id) => `${id}-title`

/** גוף הפרק: מקבץ מסכים רצופים מאותו סוג לרכיב אחד */
export default function CollectionBody({ screens }) {
  const out = []
  for (let i = 0; i < screens.length; i++) {
    const s = screens[i]
    if (s.kind === 'sourceType' || s.kind === 'method') {
      const group = []
      while (i < screens.length && screens[i].kind === s.kind) group.push(screens[i++])
      i--
      out.push(s.kind === 'sourceType' ? <SourceSpectrum key={s.id} screens={group} /> : <MethodStation key={s.id} screens={group} />)
    } else if (s.kind === 'video') {
      out.push(<VideoScreen key={s.id} screen={s} className={PLAIN_VIDEOS.has(s.id) ? 'icy-screen--videoPlain' : 'icy-screen--feature'} />)
    } else {
      out.push(<ScreenRenderer key={s.id} screen={s} />)
    }
  }
  return out
}

/* ---------- סרגל התחנות במסך צר: פס אופקי דביק ----------
   בדסקטופ התחנות מוצגות בתפריט הצד של הפרק (ChapterNav), ברשימה של חמש
   התחנות; כאן — אותו מצב "נוכחי" (אותו קו של שליש החלון), בפס קומפקטי */
const ACTIVE_LINE = 0.32

export function StationsBar() {
  const [active, setActive] = useState(STATIONS[0].id)
  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const line = window.innerHeight * ACTIVE_LINE
      let current = STATIONS[0].id
      for (const s of STATIONS) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top <= line) current = s.id
      }
      const doc = document.documentElement
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 4) current = STATIONS[STATIONS.length - 1].id
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])
  const index = STATIONS.findIndex((s) => s.id === active)

  return (
    <nav className="icy-stations" aria-label="התקדמות בפרק">
      <span className="icy-stations__current" aria-hidden="true">
        {STATIONS[index]?.label}
      </span>
      <ol className="icy-stations__list">
        {STATIONS.map((s, i) => (
          <li key={s.id} className={i < index ? 'is-past' : undefined}>
            <a className={`icy-stations__link${i === index ? ' is-active' : ''}`} href={`#${s.id}`} aria-current={i === index ? 'step' : undefined} aria-label={s.label}>
              {i + 1}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

/* ---------- המקור לאיסוף: גלוי ← חצי גלוי ← חשאי ----------
   שלושה כרטיסים בשורה, בגוון שמתכהה עם ירידת החשיפה. שלושתם אותו
   כרטיס ואותו מנגנון: כל אחד נפתח ונסגר בנפרד (אפשר שכולם פתוחים או
   כולם סגורים), וברירת המחדל — "גלוי" פתוח. כרטיס פתוח מציג המחשה,
   את כל הטקסט ודוגמה; כרטיס סגור הוא שורת הכותרת בלבד. כשרק כרטיס
   אחד פתוח הוא מקבל את העמודה הרחבה; אחרת שלוש עמודות שוות. במסך צר
   הכרטיסים זה מתחת לזה. לכל כרטיס data-screen של המסך שלו, כך שהמעקב
   אחרי מסכים שנצפו נשמר. */
function SourceSpectrum({ screens }) {
  const [openIds, setOpenIds] = useState(() => [screens[0].id])
  const uid = useId()
  const first = screens[0]
  const isOpen = (id) => openIds.includes(id)
  const toggle = (id) => setOpenIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  /* העמודה הרחבה — רק כשבדיוק כרטיס אחד פתוח */
  const wide = openIds.length === 1 ? screens.findIndex((s) => s.id === openIds[0]) : openIds.length ? 'multi' : 'none'

  return (
    <section id={first.id} className="icy-screen icy-sources" aria-labelledby={tid(first.id)}>
      <header className="icy-sources__head">
        <h2 className="section-title icy-title" id={tid(first.id)}>
          {GROUP_TITLES.sources}
        </h2>
        <span className="gold-rule" aria-hidden="true" />
        <ol className="icy-sources__scale" aria-hidden="true">
          {SOURCE_SCALE.map((name, i) => (
            <li key={name} className={`is-tone-${i}${screens.some((s) => s.scale === i && isOpen(s.id)) ? ' is-on' : ''}`}>
              {name}
            </li>
          ))}
        </ol>
      </header>

      <div className="icy-sources__row" data-open={wide}>
        {screens.map((s, i) => {
          const expanded = isOpen(s.id)
          const panel = `${uid}-panel-${i}`
          const [label, value] = splitExample(s.example)
          return (
            <article
              key={s.id}
              className={`icy-srcCard is-tone-${s.scale}${expanded ? ' is-open' : ''}`}
              data-screen={s.id}
              data-source-slide={s.slide}
            >
              <h3 className="icy-srcCard__head">
                <button type="button" className="icy-srcCard__toggle" aria-expanded={expanded} aria-controls={panel} onClick={() => toggle(s.id)}>
                  <span className="icy-srcCard__level">{SOURCE_SCALE[s.scale]}</span>
                  <span className="icy-srcCard__title">{bidi(s.title)}</span>
                  <svg className="icy-srcCard__chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
              </h3>
              {/* התוכן כולו — המחשה, טקסט ודוגמה — בתוך האזור שנפתח ונסגר */}
              <div className="icy-srcCard__body" id={panel} hidden={!expanded}>
                <div className="icy-srcCard__visual" aria-hidden="true">
                  <img src={SOURCE_IMAGES[s.scale]} alt="" width="1600" height="897" loading="lazy" decoding="async" />
                </div>
                <div className="icy-srcCard__text">
                  {s.paragraphs.map((p) => (
                    <p className="icy-p" key={p}>
                      {bidi(p)}
                    </p>
                  ))}
                </div>
                <p className="icy-srcCard__example">
                  <span className="icy-srcCard__exLabel">{label}</span>
                  <span className="icy-srcCard__exValue">{bidi(value)}</span>
                </p>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

/* "דוגמא: רשתות חברתיות" → ["דוגמא:", "רשתות חברתיות"] — לתצוגה בלבד */
function splitExample(text) {
  const i = text.indexOf(':')
  return i < 0 ? ['', text] : [text.slice(0, i + 1), text.slice(i + 1).trim()]
}

/* ---------- שיטות האיסוף: "תחנת איסוף" עם ארבע לשוניות ----------
   לשונית לכל שיטה (קוד, שם וסמל). בחירה מציגה את כל התוכן של השיטה —
   המחשה בצד אחד והטקסט בצד השני, ויתרונות וחסרונות בשתי עמודות. המעבר
   הוא Fade קצר בתוך האזור; מיקום הגלילה אינו משתנה. מקלדת: חיצים, Home,
   End (תבנית tabs של WAI-ARIA). */
function MethodStation({ screens }) {
  const first = screens[0]
  const uid = useId()
  const tabs = useRef([])
  const [sel, setSel] = useState(() => {
    const i = screens.findIndex((s) => `#${s.id}` === window.location.hash)
    return i < 0 ? 0 : i
  })
  const s = screens[sel]
  const meta = METHODS[s.id] ?? {}

  /* כל שיטה שנבחרה נחשבת מסך שנצפה */
  useEffect(() => {
    markSeen(2, s.id)
  }, [s.id])

  const go = (i) => {
    const n = (i + screens.length) % screens.length
    setSel(n)
    tabs.current[n]?.focus()
  }
  const onKey = (e) => {
    /* RTL: החץ השמאלי מתקדם לשונית אחת קדימה */
    const map = { ArrowLeft: sel + 1, ArrowRight: sel - 1, Home: 0, End: screens.length - 1 }
    if (e.key in map) {
      e.preventDefault()
      go(map[e.key])
    }
  }

  return (
    <section id={first.id} className="icy-screen icy-methods" aria-labelledby={tid(first.id)}>
      <ScreenHead id={tid(first.id)} title={GROUP_TITLES.methods} />
      <div className="icy-methods__tabs" role="tablist" aria-label={GROUP_TITLES.methods} onKeyDown={onKey}>
        {screens.map((m, i) => {
          const info = METHODS[m.id] ?? {}
          const on = i === sel
          return (
            <button
              key={m.id}
              ref={(el) => (tabs.current[i] = el)}
              type="button"
              role="tab"
              id={`${uid}-tab-${i}`}
              aria-selected={on}
              aria-controls={`${uid}-panel`}
              tabIndex={on ? 0 : -1}
              className={`icy-methodTab${on ? ' is-on' : ''}`}
              onClick={() => setSel(i)}
            >
              <span className="icy-methodTab__icon" aria-hidden="true">
                <LineIcon name={info.icon} />
              </span>
              <span className="icy-methodTab__code" dir="ltr">
                {info.code}
              </span>
              <span className="icy-methodTab__name">{info.name}</span>
            </button>
          )
        })}
      </div>

      <div
        key={s.id}
        id={`${uid}-panel`}
        role="tabpanel"
        aria-labelledby={`${uid}-tab-${sel}`}
        className="icy-methodPanel"
        data-screen={s.id}
        data-source-slide={s.slide}
        tabIndex={0}
      >
        <div className="icy-methodPanel__visual" aria-hidden="true">
          <img key={s.id} src={meta.image} alt="" width="1600" height="897" decoding="async" />
        </div>
        <div className="icy-methodPanel__body">
          <h3 className="icy-methodPanel__title">{bidi(s.title)}</h3>
          <p className="lead icy-lead">{bidi(s.intro)}</p>
          {s.subs ? (
            <ul className="icy-subs">
              {s.subs.map((sub) => (
                <li className="icy-sub" key={sub}>
                  <Term text={sub} sep={s.subTerm} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="icy-methodPanel__pc">
          <section className="icy-mpc is-pros" aria-labelledby={`${uid}-pros`}>
            <h4 className="icy-mpc__title" id={`${uid}-pros`}>
              <span className="icy-mpc__mark" aria-hidden="true">
                <LineIcon name="plus" />
              </span>
              {s.prosLabel}
            </h4>
            <ul className="icy-mpc__list">
              {s.pros.map((p) => (
                <li key={p}>
                  <Term text={p} sep={s.term} />
                </li>
              ))}
            </ul>
          </section>
          <section className="icy-mpc is-cons" aria-labelledby={`${uid}-cons`}>
            <h4 className="icy-mpc__title" id={`${uid}-cons`}>
              <span className="icy-mpc__mark" aria-hidden="true">
                <LineIcon name="minus" />
              </span>
              {s.consLabel}
            </h4>
            <ul className="icy-mpc__list">
              {s.cons.map((p) => (
                <li key={p}>
                  <Term text={p} sep={s.term} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </section>
  )
}

/* ---------- סמלים קוויים (24×24) ---------- */
function LineIcon({ name }) {
  const paths = {
    sigint: (
      <>
        <path d="M12 12v9M8.5 21h7M12 12l-3 9M12 12l3 9" />
        <circle cx="12" cy="10" r="1.6" />
        <path d="M8.8 6.8a4.5 4.5 0 0 0 0 6.4M15.2 6.8a4.5 4.5 0 0 1 0 6.4M6.3 4.3a8 8 0 0 0 0 11.4M17.7 4.3a8 8 0 0 1 0 11.4" />
      </>
    ),
    visint: (
      <>
        <path d="M3 9h11l4-3v12l-4-3H3z" />
        <circle cx="8.5" cy="12" r="2.4" />
        <path d="M6 18v3M3 21h6" />
      </>
    ),
    osint: (
      <>
        <rect x="3" y="4" width="18" height="13" rx="1.8" />
        <path d="M9 21h6M12 17v4" />
        <circle cx="8" cy="9" r="1.3" />
        <circle cx="16" cy="8" r="1.3" />
        <circle cx="13" cy="13" r="1.3" />
        <path d="m9.2 9.5 2.8 2.7M14.8 8.6l-1.3 3.2" />
      </>
    ),
    humint: (
      <>
        <circle cx="7.5" cy="8" r="2.6" />
        <circle cx="16.5" cy="8" r="2.6" />
        <path d="M2.5 19.5a5 5 0 0 1 10 0M11.5 19.5a5 5 0 0 1 10 0" />
        <path d="M10 3.5h4.5a1 1 0 0 1 1 1v1.5" />
      </>
    ),
    plus: <path d="M12 6v12M6 12h12" />,
    minus: <path d="M6 12h12" />,
  }
  return (
    <svg viewBox="0 0 24 24" focusable="false" className="icy-lineIcon">
      {paths[name] ?? null}
    </svg>
  )
}

