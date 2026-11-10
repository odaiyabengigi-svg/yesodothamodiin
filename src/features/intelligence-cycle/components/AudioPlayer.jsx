import { useEffect, useRef, useState } from 'react'
import { ui } from '../data/ui'

/* נגן הקטע הקולי — מותאם, בלי ה-controls של הדפדפן. מימין לשמאל: כפתור
   השמעה/עצירה, "קטע קולי", פס התקדמות (אפשר ללחוץ, לגרור ולהזיז במקלדת),
   וזמן נוכחי / זמן כולל. אין השמעה אוטומטית; בסוף הקטע הכפתור חוזר
   להשמעה והפס נשאר מלא. כשנגן אחד מתחיל — כל נגן אחר באתר נעצר.
   הרכיב נטען מחדש בכל כניסה לשאלה (key), ולכן תמיד מתחיל מ-0:00, והקטע
   נעצר כשיוצאים ממנה. */

let playing = null

const fmt = (t) => {
  if (!Number.isFinite(t) || t < 0) t = 0
  const s = Math.floor(t)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export default function AudioPlayer({ src }) {
  const audio = useRef(null)
  const [on, setOn] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    const a = audio.current
    return () => {
      a?.pause()
      if (playing === a) playing = null
    }
  }, [])

  const toggle = () => {
    const a = audio.current
    if (!a) return
    if (a.paused) {
      if (playing && playing !== a) playing.pause()
      playing = a
      if (a.ended || a.currentTime >= a.duration) a.currentTime = 0
      a.play().catch(() => setOn(false))
    } else {
      a.pause()
    }
  }

  const seek = (v) => {
    const a = audio.current
    if (!a || !duration) return
    a.currentTime = Math.max(0, Math.min(duration, v))
    setTime(a.currentTime)
  }

  const pct = duration ? Math.min(100, (time / duration) * 100) : 0

  return (
    <div className={`icy-audio is-live${on ? ' is-playing' : ''}`}>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onPlay={() => setOn(true)}
        onPause={() => setOn(false)}
        onEnded={(e) => {
          setOn(false)
          setTime(e.currentTarget.duration)
        }}
      />
      <button type="button" className="icy-audio__play" onClick={toggle} aria-label={on ? ui.audioPause : ui.audioPlay}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          {on ? <path d="M8 5.5v13M16 5.5v13" /> : <path d="M17.5 12 8 6v12z" />}
        </svg>
      </button>
      <span className="icy-audio__label">
        <span className="icy-audio__name">{ui.audioName}</span>
        <span className="icy-audio__hint">{ui.audioListen}</span>
      </span>
      <input
        className="icy-audio__seek"
        type="range"
        min={0}
        max={duration || 0}
        step={0.1}
        value={Math.min(time, duration || 0)}
        disabled={!duration}
        style={{ '--p': `${pct}%` }}
        aria-label={ui.audioSeek}
        aria-valuetext={ui.audioTime(fmt(time), fmt(duration))}
        onChange={(e) => seek(Number(e.target.value))}
        onKeyDown={(e) => {
          /* קפיצות של 5 שניות; ב-RTL שמאלה היא קדימה */
          const d = { ArrowLeft: 5, ArrowRight: -5, ArrowUp: 5, ArrowDown: -5, PageUp: 15, PageDown: -15 }[e.key]
          if (d == null) return
          e.preventDefault()
          seek(time + d)
        }}
      />
      <span className="icy-audio__time" dir="ltr" aria-hidden="true">
        {fmt(time)} / {fmt(duration)}
      </span>
    </div>
  )
}
