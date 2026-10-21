import { useId } from 'react'
import Icon from '../../../components/Icons/Icons'
import { ui } from '../data/ui'
import { bidi } from '../components/Bidi'

/* צורות התשובה של "אני רק שאלונת" (◇ ● ▲ ◆) כתובות במקור בתחילת האפשרות
   או בסופה. הצורה מוצגת כסמן קבוע לצד האפשרות, והטקסט — בלעדיה. */
const GLYPH = /^([◇◆●▲■])\s+|\s+([◇◆●▲■])$/

export function splitGlyph(text) {
  const m = GLYPH.exec(text)
  if (!m) return [null, text]
  return [m[1] ?? m[2], text.replace(GLYPH, '')]
}

/**
 * רשימת אפשרויות — כפתורי רדיו (בחירה יחידה) או תיבות סימון (בחירה
 * מרובה) אמיתיים, כך שמקלדת וקוראי מסך עובדים כמו בכל טופס.
 *
 * value — אינדקס (יחידה) או מערך אינדקסים (מרובה). checked — אחרי בדיקה:
 * האפשרויות ננעלות ומסומנות. בבחירה יחידה התשובה הנכונה מסומנת תמיד;
 * בבחירה מרובה גם נכונה שלא נבחרה ("missed").
 */
export default function OptionList({
  options,
  multi = false,
  value,
  onChange,
  checked = false,
  correct,
  numbered = false,
  legend,
  glyphs = false,
  variant = 'rows',
}) {
  const name = useId()
  const correctSet = new Set(Array.isArray(correct) ? correct : [correct])
  const selected = new Set(multi ? value ?? [] : value == null ? [] : [value])

  const toggle = (i) => {
    if (checked) return
    if (!multi) return onChange(i)
    const next = new Set(selected)
    if (next.has(i)) next.delete(i)
    else next.add(i)
    onChange([...next].sort((a, b) => a - b))
  }

  return (
    <fieldset className={`icy-opts icy-opts--${variant}${checked ? ' is-checked' : ''}`}>
      {legend ? <legend className="icy-opts__legend">{legend}</legend> : null}
      {options.map((opt, i) => {
        const sel = selected.has(i)
        const right = checked && correctSet.has(i) && (sel || !multi)
        const wrong = checked && sel && !correctSet.has(i)
        const missed = checked && multi && !sel && correctSet.has(i)
        const [glyph, text] = glyphs ? splitGlyph(opt) : [null, opt]
        const cls = ['icy-opt', sel && 'is-selected', right && 'is-correct', wrong && 'is-wrong', missed && 'is-missed']
          .filter(Boolean)
          .join(' ')
        return (
          <label className={cls} key={i}>
            <input
              className="icy-opt__input"
              type={multi ? 'checkbox' : 'radio'}
              name={name}
              checked={sel}
              disabled={checked}
              onChange={() => toggle(i)}
            />
            <span className={`icy-opt__mark icy-opt__mark--${multi ? 'box' : 'dot'}`} aria-hidden="true">
              {right || missed ? <Icon name="check" size={14} /> : wrong ? <Icon name="close" size={13} /> : null}
            </span>
            {numbered ? <span className="icy-opt__num">{i + 1}.</span> : null}
            {glyph ? (
              <span className="icy-opt__glyph" data-glyph={glyph} aria-hidden="true">
                {glyph}
              </span>
            ) : null}
            <span className="icy-opt__text">{bidi(text)}</span>
            {right || missed ? <span className="sr-only"> — {ui.correct}</span> : null}
            {wrong ? <span className="sr-only"> — {ui.incorrect}</span> : null}
          </label>
        )
      })}
    </fieldset>
  )
}
