import { useEffect, useRef, useState } from 'react'
import Icon from '../../../components/Icons/Icons'
import Screen, { ScreenHead } from '../components/Screen'
import { bidi } from '../components/Bidi'
import { introDesign } from '../data/intro'

/* ---------- "מבוא למארז מעגל המודיעין" (שקף 3) ----------
   שני טורים: מימין הכותרת ובלוקי הטקסט — לכל בלוק אייקון וקו זהב — ובאמצעם
   פס כהה עם ארבעת השלבים; משמאל ויזואל המצפן והגלובוס (התמונה היחידה
   במסך). במסך צר — טור אחד, והוויזואל אחרי התוכן.

   שורת השלבים שבמקור ("תכנון והכוונה – איסוף –מחקר והערכה – הפצה
   והנגשה") מוצגת כפס: המילים כפי שהן, והקווים המפרידים הופכים לחצים.

   כניסה: כשהמסך נכנס לחלון בפעם הראשונה הכותרת, הבלוקים והפס עולים
   בהדרגה והוויזואל נמוג פנימה. מסך שכבר בחלון בטעינה (למשל בכניסה
   מעוגן), או כשמבוקש פחות תנועה — מוצג מיד. */

/* שני אייקונים שאין בספריית האתר — באותה שפה: קו currentColor בעובי 1.6 */
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }
const EXTRA_ICONS = {
  /* שכבות מידע */
  layers: (
    <>
      <path {...P} d="M12 3.8 3.5 8.2 12 12.6l8.5-4.4L12 3.8Z" />
      <path {...P} d="m3.5 12.2 8.5 4.4 8.5-4.4" />
      <path {...P} d="m3.5 16.2 8.5 4.4 8.5-4.4" />
    </>
  ),
  /* משקפת */
  binoculars: (
    <>
      <circle {...P} cx="6.8" cy="15.6" r="3.4" />
      <circle {...P} cx="17.2" cy="15.6" r="3.4" />
      <path {...P} d="M10.2 15.6h3.6" />
      <path {...P} d="M3.6 14.4 5.9 7a1.7 1.7 0 0 1 1.6-1.2h.5a1.7 1.7 0 0 1 1.7 1.7v6" />
      <path {...P} d="M20.4 14.4 18.1 7a1.7 1.7 0 0 0-1.6-1.2H16a1.7 1.7 0 0 0-1.7 1.7v6" />
    </>
  ),
}

function IntroIcon({ name, size }) {
  if (!EXTRA_ICONS[name]) return <Icon name={name} size={size} />
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {EXTRA_ICONS[name]}
    </svg>
  )
}

/** 'static' — מוצג מיד; 'waiting' — מחכה לכניסה לחלון; 'in' — מתנגן */
function useEntrance(ref) {
  const [phase, setPhase] = useState('static')
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    if (el.getBoundingClientRect().top < window.innerHeight * 0.85) return undefined
    setPhase('waiting')
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setPhase('in')
        io.disconnect()
      },
      { rootMargin: '0px 0px -15% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
  return phase
}

const STEP = 110 // מרווח הזמן בין הופעת בלוק לבלוק (ms)

function IntroBlock({ block, icon, delay }) {
  return (
    <div className="icy-intro__block icy-intro__anim" style={{ '--delay': `${delay}ms` }}>
      <span className="icy-intro__icon" aria-hidden="true">
        <IntroIcon name={icon} size={28} />
      </span>
      <p className={`icy-intro__text${block.t === 'lead' ? ' icy-intro__text--lead' : ''}`}>{bidi(block.text)}</p>
    </div>
  )
}

/** פס ארבעת השלבים — רשימה ממוספרת, כדי שקורא מסך ישמע את הרצף */
function StageBar({ text, delay }) {
  const names = text.split(/\s*–\s*/).filter(Boolean)
  return (
    <div className="icy-intro__bar icy-intro__anim" style={{ '--delay': `${delay}ms` }}>
      <ol className="icy-intro__stages">
        {names.map((name, i) => (
          <li className="icy-intro__stage" key={name}>
            <span className="icy-intro__stageBody">
              <span className="icy-intro__stageIcon" aria-hidden="true">
                <IntroIcon name={introDesign.stageIcons[i]} size={26} />
              </span>
              <span className="icy-intro__stageName">{bidi(name)}</span>
            </span>
            {i < names.length - 1 ? (
              <span className="icy-intro__chev" aria-hidden="true">
                <Icon name="chevron" size={24} />
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  )
}

export default function IntroScreen({ screen: s }) {
  const gridRef = useRef(null)
  const phase = useEntrance(gridRef)
  const titleId = `${s.id}-title`

  /* הבלוקים שלפני שורת השלבים, השורה עצמה (הפס), והבלוקים שאחריה; לכל
     בלוק טקסט — האייקון שלו לפי הסדר */
  let icon = 0
  const items = s.body.map((b) => (b.t === 'line' ? { block: b } : { block: b, icon: introDesign.textIcons[icon++] }))
  const split = items.findIndex((x) => x.block.t === 'line')
  const pre = split < 0 ? items : items.slice(0, split)
  const post = split < 0 ? [] : items.slice(split + 1)
  const barDelay = 150 + pre.length * STEP + 60

  return (
    <Screen screen={s} titleId={titleId} className={`icy-intro is-${phase}`}>
      <div className="icy-intro__grid" ref={gridRef}>
        <div className="icy-intro__head icy-intro__anim">
          <ScreenHead id={titleId} title={s.title} />
        </div>

        <div className="icy-intro__group icy-intro__pre">
          {pre.map((x, i) => (
            <IntroBlock key={i} block={x.block} icon={x.icon} delay={150 + i * STEP} />
          ))}
        </div>

        {split >= 0 ? <StageBar text={items[split].block.text} delay={barDelay} /> : null}

        {post.length ? (
          <div className="icy-intro__group icy-intro__post">
            {post.map((x, i) => (
              <IntroBlock key={i} block={x.block} icon={x.icon} delay={barDelay + (i + 1) * STEP + 60} />
            ))}
          </div>
        ) : null}

        <div className="icy-intro__visual icy-intro__anim" style={{ '--delay': '120ms' }}>
          <img
            src={introDesign.visual.src}
            alt=""
            width={introDesign.visual.width}
            height={introDesign.visual.height}
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
    </Screen>
  )
}
