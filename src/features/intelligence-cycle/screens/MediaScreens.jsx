import Icon from '../../../components/Icons/Icons'
import Screen, { ScreenHead } from '../components/Screen'
import { media } from '../data/media'
import { ui } from '../data/ui'

const tid = (s) => `${s.id}-title`

/* מסגרת נגן. אף אחד מסרטוני הלומדה אינו מוטמע בקובץ המקור, ולכן המסגרת
   היא placeholder ברור: שם הסרטון כפי שהוא בשקף, ושורה שהסרטון יתווסף.
   במסגרת המלאה השם בתוך הנגן; במסגרת המוקטנת (שקף 2) — לצדו.
   data-missing-media מסמן אותה לבדיקות. */
export function VideoFrame({ name, size = 'full' }) {
  const caption = (
    <span className="icy-video__caption">
      <span className="icy-video__name">{name}</span>
      <span className="icy-video__pending">{ui.videoPending}</span>
    </span>
  )
  return (
    <figure
      className={`icy-video icy-video--${size}`}
      role="img"
      aria-label={`${name} — ${ui.videoPending}`}
      data-missing-media="video"
    >
      <div className="icy-video__frame">
        <span className="icy-video__play" aria-hidden="true">
          <Icon name="play" size={size === 'full' ? 30 : 18} />
        </span>
        {size === 'full' ? caption : null}
      </div>
      {size === 'full' ? null : caption}
    </figure>
  )
}

/* ---------- מסך סרטון ---------- */
export function VideoScreen({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <VideoFrame name={s.video} />
    </Screen>
  )
}

/* ---------- שקף 2 — שלושה סרטונים והתמונה שבשקף ---------- */
export function VideosScreen({ screen: s }) {
  const img = media[s.image.key]
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <div className="icy-videos">
        <ul className="icy-videos__list">
          {s.videos.map((v) => (
            <li key={v}>
              <VideoFrame name={v} size="compact" />
            </li>
          ))}
        </ul>
        <figure className="icy-videos__image">
          <img src={img.src} width={img.width} height={img.height} alt={s.image.alt} loading="lazy" />
        </figure>
      </div>
    </Screen>
  )
}
