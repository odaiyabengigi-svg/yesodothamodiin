import { useCallback, useState } from 'react'
import { ui } from '../data/ui'

/**
 * מנגנון שיבוץ משותף — מילים ממאגר אל מקומות חסרים (שקפים 46–47, 86),
 * ומספרי תיאור אל תחומים (שקף 75).
 *
 * שלוש דרכי הפעלה שקולות:
 *   גרירה בעכבר — גוררים פריט מן המאגר אל מקום;
 *   הקשה — בוחרים פריט ואז מקום (במגע אין גרירה, ולכן זו הדרך בטלפון);
 *   מקלדת — Tab אל פריט, Enter לבחירה, Tab אל מקום, Enter לשיבוץ.
 * מקום תפוס שנלחץ בלי פריט בחור — הפריט שבו חוזר למאגר.
 */
export function useFill(slotCount) {
  const [placed, setPlaced] = useState(() => Array(slotCount).fill(null))
  const [picked, setPicked] = useState(null)
  const [checked, setChecked] = useState(false)

  const place = useCallback(
    (slot, itemId) => {
      if (checked || itemId == null) return
      setPlaced((prev) => {
        const next = prev.map((x) => (x === itemId ? null : x))
        next[slot] = itemId
        return next
      })
      setPicked(null)
    },
    [checked],
  )

  const clear = useCallback(
    (slot) => {
      if (checked) return
      setPlaced((prev) => prev.map((x, i) => (i === slot ? null : x)))
    },
    [checked],
  )

  const reset = useCallback(() => {
    setPlaced(Array(slotCount).fill(null))
    setPicked(null)
    setChecked(false)
  }, [slotCount])

  const full = placed.every((x) => x != null)

  return { placed, picked, setPicked, place, clear, reset, checked, setChecked, full }
}

/** פריט במאגר */
export function BankItem({ id, label, fill, className = '' }) {
  const { picked, setPicked, checked } = fill
  const on = picked === id
  return (
    <button
      type="button"
      className={`icy-chip${on ? ' is-picked' : ''}${className ? ` ${className}` : ''}`}
      aria-pressed={on}
      disabled={checked}
      draggable={!checked}
      onClick={() => setPicked(on ? null : id)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setPicked(null)
      }}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', String(id))
        e.dataTransfer.effectAllowed = 'move'
        setPicked(id)
      }}
      onDragEnd={() => setPicked(null)}
    >
      {label}
    </button>
  )
}

/** מקום חסר. label — שם נגיש למקום; state — 'ok' / 'off' אחרי בדיקה */
export function Slot({ index, fill, labelOf, label, state, className = '' }) {
  const { placed, picked, place, clear, checked } = fill
  const itemId = placed[index]
  const filled = itemId != null
  const [over, setOver] = useState(false)

  const onClick = () => {
    if (checked) return
    if (picked != null) place(index, picked)
    else if (filled) clear(index)
  }

  const content = filled ? labelOf(itemId) : null
  const aria = filled
    ? picked != null
      ? `${label}: ${content}. ${ui.placeHere}`
      : `${label}: ${content}. ${ui.remove(content)}`
    : picked != null
      ? `${label}: ${ui.placeHere}`
      : `${label}: ${ui.emptySlot}`

  return (
    <button
      type="button"
      className={[
        'icy-slot',
        filled && 'is-filled',
        picked != null && !checked && 'is-ready',
        over && 'is-over',
        state === 'ok' && 'is-ok',
        state === 'off' && 'is-off',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={aria}
      disabled={checked}
      onClick={onClick}
      onDragOver={(e) => {
        if (checked) return
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const raw = e.dataTransfer.getData('text/plain')
        if (raw !== '') place(index, Number.isNaN(Number(raw)) ? raw : Number(raw))
      }}
    >
      {filled ? <span className="icy-slot__word">{content}</span> : <span className="icy-slot__gap" aria-hidden="true" />}
    </button>
  )
}
