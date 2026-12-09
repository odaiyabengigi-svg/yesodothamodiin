import { useId } from 'react'
import { ui } from '../../data/ui'
import '../../styles/c3-learn.css'

/* ---------- "מה נלמד?" (שקף 59) — טקסט מימין, המחשה משמאל ----------
   המקטע עצמו (Section עם className="c3-lo") הוא רשת של שתי עמודות:
   הכותרת, פסקת הפתיחה ו"הנושאים בפרק" בעמודה הימנית, וההמחשה בשמאלית.
   הנושאים הם רשימה סטטית — לא קישורים, לא כפתורים, בלי ריחוף.
   ההנחיה "לחצו על כל נושא להרחבה." הוסרה לבקשת המשתמש (ראו REMOVED
   ב-qa/check-content.mjs), כי אין עוד מה ללחוץ. */

/* גלי קול: גובה כל פס, משמאל לימין */
const WAVE = [10, 18, 30, 16, 44, 24, 62, 34, 78, 40, 56, 22, 70, 30, 46, 18, 34, 12, 22, 8]

/* נקודת מידע זהובה עם הילה */
function Spot({ x, y, r = 6.5 }) {
  return (
    <g className="c3-lo__spot">
      <circle cx={x} cy={y} r={r * 3} className="c3-lo__halo" />
      <circle cx={x} cy={y} r={r * 2} className="c3-lo__ring" />
      <circle cx={x} cy={y} r={r} className="c3-lo__dot" />
    </g>
  )
}

/* ההמחשה: עין מופשטת במרכז מכ"ם, קווי איתור, גלי קול, נקודות מידע,
   ובתחתית — כדור ארץ ורכסים בהירים. כולה דועכת אל הרקע (mask), בלי
   מסגרת ובלי טקסט. דקורטיבית בלבד. */
function LearnArt() {
  const uid = `c3lo${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const id = (name) => `${uid}-${name}`
  const url = (name) => `url(#${id(name)})`
  return (
    <div className="c3-lo__art" aria-hidden="true">
      <svg viewBox="0 0 600 600" focusable="false" preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id={id('fade')} cx="0.48" cy="0.52" r="0.56">
            <stop offset="0.6" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id={id('mask')} maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="600">
            <rect width="600" height="600" fill={url('fade')} />
          </mask>
          {/* דעיכה נוספת בתחתית, כדי שהכדור והרכסים לא ייחתכו בקו ישר */}
          <linearGradient id={id('low')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.7" stopColor="#fff" />
            <stop offset="0.98" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={id('lowMask')} maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="600">
            <rect width="600" height="600" fill={url('low')} />
          </mask>
          <linearGradient id={id('globe')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c3d0d9" />
            <stop offset="0.5" stopColor="#dfe3dc" />
            <stop offset="1" stopColor="#efe8d8" />
          </linearGradient>
          <radialGradient id={id('pupil')} cx="0.38" cy="0.35" r="0.75">
            <stop offset="0" stopColor="#e2c47a" />
            <stop offset="1" stopColor="var(--gold)" />
          </radialGradient>
          <filter id={id('mist')} x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <clipPath id={id('earth')}>
            <circle cx="300" cy="960" r="480" />
          </clipPath>
        </defs>

        <g mask={url('mask')}>
        <g mask={url('lowMask')}>
          {/* טופוגרפיה בהירה מאוד */}
          <g className="c3-lo__topo">
            <path d="M40 150c40-50 120-60 170-30s40 90-10 120-140 30-170-10-20-50 10-80z" />
            <path d="M70 160c30-30 85-34 115-14s24 58-8 76-92 18-110-8-14-34 3-54z" />
            <path d="M100 168c18-16 48-18 64-6s14 30-4 40-50 10-60-6-8-18 0-28z" />
            <path d="M420 330c50-30 130-20 150 30s-30 100-90 100-110-20-110-60 10-50 50-70z" />
            <path d="M450 350c34-18 88-12 100 20s-20 66-60 66-72-14-72-40 6-32 32-46z" />
          </g>

          {/* רכסים ואובך בתחתית */}
          <g filter={url('mist')}>
            <path className="c3-lo__ridge c3-lo__ridge--far" d="M0 430c50-34 96-22 140-46s86-8 128 8 92-34 150-30 104 30 182 6v232H0z" />
            <path className="c3-lo__ridge c3-lo__ridge--near" d="M0 470c60-20 110 4 170-18s100-6 150 10 110-20 170-12 80 10 110 2v148H0z" />
          </g>

          {/* כדור הארץ */}
          <circle cx="300" cy="960" r="480" fill={url('globe')} className="c3-lo__globe" />
          <g clipPath={url('earth')}>
            <path className="c3-lo__land" d="M150 520c40-22 90-20 120 2s20 50 60 56 70 8 80 30H120c-10-30 0-70 30-88z" />
            <path className="c3-lo__land" d="M380 500c30-10 70-4 90 14s50 20 60 40-10 30-40 40H400c-20-30-40-80-20-94z" />
            <g className="c3-lo__grid">
              <path d="M-40 560Q300 470 640 560" />
              <path d="M-40 610Q300 530 640 610" />
              <path d="M300 470v140M190 485q-30 60-40 125M410 485q30 60 40 125" />
            </g>
          </g>
          <path className="c3-lo__rim" d="M-120 600a480 480 0 0 1 840 0" />

          {/* מכ"ם: מעגלים, קשתות שבורות, טבעת מקווקוות וקווי איתור */}
          <g className="c3-lo__radar">
            <circle cx="300" cy="250" r="190" className="c3-lo__outer" />
            <circle cx="300" cy="250" r="140" />
            <circle cx="300" cy="250" r="98" className="c3-lo__mid" />
            <path className="c3-lo__arc" d="M300 132a118 118 0 0 1 102 59M418 250a118 118 0 0 1-49 96M231 346a118 118 0 0 1-49-96M198 191a118 118 0 0 1 64-55" />
            <path className="c3-lo__cross" d="M300 40v150M300 310v150M70 250h136M394 250h110" />
            <path className="c3-lo__ticks" d="M300 108v10M300 382v10M158 250h10M432 250h10" />
          </g>

          {/* גלי קול */}
          <g className="c3-lo__wave">
            {WAVE.map((h, i) => (
              <path key={i} d={`M${430 + i * 7} ${250 - h / 2}v${h}`} />
            ))}
          </g>

          {/* קווי מידע זהובים ונקודות */}
          <g className="c3-lo__paths">
            <path d="M40 520C70 450 92 392 118 352s88-72 142-96" />
            <path d="M342 238c50-22 82-50 104-92s46-66 92-84" />
            <path d="M318 478c50-8 98-40 128-92" />
          </g>
          <Spot x={118} y={352} />
          <Spot x={446} y={146} />
          <Spot x={318} y={478} />
          <Spot x={58} y={472} r={4} />

          {/* העין */}
          <g className="c3-lo__eye">
            <path className="c3-lo__lid" d="M214 250c26-38 60-56 86-56s60 18 86 56c-26 38-60 56-86 56s-60-18-86-56z" />
            <circle cx="300" cy="250" r="31" className="c3-lo__iris" />
            <circle cx="300" cy="250" r="19" fill={url('pupil')} />
            <circle cx="293" cy="243" r="4.5" className="c3-lo__glint" />
          </g>

          {/* עין קטנה וכוונת — עיטור עדין בפינה */}
          <g className="c3-lo__mini">
            <circle cx="96" cy="92" r="46" />
            <circle cx="96" cy="92" r="28" />
            <path d="M40 92h112M96 36v112" />
            <path d="M70 92c8-11 17-16 26-16s18 5 26 16c-8 11-17 16-26 16s-18-5-26-16z" />
            <circle cx="96" cy="92" r="6" />
          </g>
        </g>
        </g>
      </svg>
    </div>
  )
}

/* items — שלושת הנושאים כפי שהם בשקף */
export default function LearnOverview({ items }) {
  const headId = useId()
  return (
    <>
      <div className="c3-lo__topics">
        <h3 className="c3-lo__topicsTitle" id={headId}>
          {ui.learnTopics}
        </h3>
        <ul className="c3-lo__list" aria-labelledby={headId}>
          {items.map((item) => (
            <li key={item.text} className="c3-lo__item">
              {item.text}
            </li>
          ))}
        </ul>
      </div>
      <LearnArt />
    </>
  )
}
