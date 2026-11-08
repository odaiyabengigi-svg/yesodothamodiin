import Icon from '../../../components/Icons/Icons'
import Screen, { ScreenHead } from '../components/Screen'
import { ui } from '../data/ui'

const tid = (s) => `${s.id}-title`

/* מסגרת נגן. אף אחד מסרטוני הלומדה אינו מוטמע בקובץ המקור, ולכן המסגרת
   היא placeholder ברור: שם הסרטון כפי שהוא בשקף, ושורה שהסרטון יתווסף.
   data-missing-media מסמן אותה לבדיקות. */
export function VideoFrame({ name }) {
  return (
    <figure className="icy-video" role="img" aria-label={`${name} — ${ui.videoPending}`} data-missing-media="video">
      <div className="icy-video__frame">
        <span className="icy-video__play" aria-hidden="true">
          <Icon name="play" size={30} />
        </span>
        <span className="icy-video__caption">
          <span className="icy-video__name">{name}</span>
          <span className="icy-video__pending">{ui.videoPending}</span>
        </span>
      </div>
    </figure>
  )
}

/* ---------- מסך סרטון (שקפים 2 ו-8) ----------
   className — עיצוב לפי הקשר (בפרק 2: סרטון פתיחה גדול, או סרטון פתוח על רקע העמוד) */
export function VideoScreen({ screen: s, className }) {
  return (
    <Screen screen={s} titleId={tid(s)} className={className}>
      <ScreenHead id={tid(s)} title={s.title} />
      <VideoFrame name={s.video} />
    </Screen>
  )
}
