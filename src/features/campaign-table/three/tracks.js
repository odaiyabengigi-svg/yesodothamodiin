import { Vector3 } from 'three'
import { easeInOut } from './scene'

/* מסלולי הנפשה פשוטים. כל ערך מונפש הוא "מסלול" עם יעד ומשך קבוע
   (250–500 מ"ש). יעד חדש מבטל את ההנפשה הקודמת: המסלול ממשיך מן הערך
   הנוכחי אל היעד החדש — אין הנפשה שנערמת על הנפשה ואין קפיצה בסוף. */

export class Track {
  constructor(v) {
    this.v = v
    this.from = v
    this.to = v
    this.t0 = 0
    this.dur = 0
  }

  /** יעד חדש (רק אם השתנה) */
  set(to, dur, now) {
    if (to === this.to) return
    this.from = this.v
    this.to = to
    this.t0 = now
    this.dur = dur
  }

  /** קפיצה מיידית — תנועה מופחתת, או נקודת התחלה של חשיפה */
  jump(v) {
    this.v = this.from = this.to = v
    this.dur = 0
  }

  step(now) {
    const k = this.dur > 0 ? Math.min(1, (now - this.t0) / this.dur) : 1
    this.v = this.from + (this.to - this.from) * easeInOut(k)
    return this.v
  }

  moving(now) {
    return this.dur > 0 && now < this.t0 + this.dur
  }
}

/** מסלול של נקודה במרחב, עם קשת קלה כלפי מעלה (arc) — כלי שמורם ומונח */
export class VTrack {
  constructor(v, arc = 0) {
    this.v = v.clone()
    this.from = v.clone()
    this.to = v.clone()
    this.arc = arc
    this.t0 = 0
    this.dur = 0
  }

  set(to, dur, now) {
    if (to.equals(this.to)) return
    this.from.copy(this.v)
    this.to.copy(to)
    this.t0 = now
    this.dur = dur
  }

  jump(v) {
    this.v.copy(v)
    this.from.copy(v)
    this.to.copy(v)
    this.dur = 0
  }

  step(now) {
    const k = this.dur > 0 ? Math.min(1, (now - this.t0) / this.dur) : 1
    const e = easeInOut(k)
    this.v.lerpVectors(this.from, this.to, e)
    if (this.arc && k < 1) this.v.y += Math.sin(Math.PI * e) * this.arc
    return this.v
  }

  moving(now) {
    return this.dur > 0 && now < this.t0 + this.dur
  }
}

export const tmp = new Vector3()
