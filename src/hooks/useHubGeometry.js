import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/* מדידה של מפה עם מרכז — המעגל המרכזי ונקודות החיבור של הפריטים
   שסביבו, כל אחד כמרכז ורדיוס ביחס למפה עצמה. הקווים נמתחים בין
   הנקודות האלה במקום שבו הרשת הניחה אותן בפועל, ולכן הם נכונים בכל
   רוחב ובכל שבירת שורות. המדידה חוזרת בכל שינוי גודל של המפה, וגם
   כשהגופנים מסיימים להיטען — הם משנים את שבירת השורות.

   hub.inFlow מסמן מעגל שיושב בזרימה הרגילה (position: static, כמו
   בפריסה הצרה) — אז מיקומו הנמדד הוא הקובע, ואין למקם אותו מחדש.

   watch: ערך שכשהוא משתנה (רשימת הפריטים) המפה נמדדת מחדש. */
export default function useHubGeometry(watch) {
  const mapRef = useRef(null)
  const hubRef = useRef(null)
  const pointRefs = useRef([])
  const [geo, setGeo] = useState(null)

  const measure = useCallback(() => {
    const map = mapRef.current
    const hub = hubRef.current
    if (!map || !hub) return
    const box = map.getBoundingClientRect()
    const place = (el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, r: r.width / 2 }
    }
    setGeo({
      w: box.width,
      h: box.height,
      hub: { ...place(hub), inFlow: getComputedStyle(hub).position === 'static' },
      points: pointRefs.current.filter(Boolean).map(place),
    })
  }, [])

  useLayoutEffect(() => {
    measure()
    const map = mapRef.current
    if (!map || typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(measure)
    ro.observe(map)
    return () => ro.disconnect()
  }, [watch, measure])

  useEffect(() => {
    if (!document.fonts) return undefined
    let alive = true
    document.fonts.ready.then(() => {
      if (alive) measure()
    })
    return () => {
      alive = false
    }
  }, [measure])

  return { mapRef, hubRef, pointRefs, geo }
}
