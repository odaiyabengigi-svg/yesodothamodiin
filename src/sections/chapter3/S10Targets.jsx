import VideoPlaceholder from '../../components/VideoPlaceholder/VideoPlaceholder'
import ScenarioPicker from '../../components/ScenarioPicker/ScenarioPicker'
import { targets as tg } from '../../data/chapter3'
import './chapter3.css'

/* עמודים 17–18 — מודיעין למטרות: הסרטון, ואחריו התרגול. בכל תרחיש
   שתי שאלות, כמו בקובץ — האם ניתן לפעול נגד המטרה, ומי הדרג שיטפל
   בה — ברכיב התרחישים הקיים. בלוק העיקרון וסולם הדרגים שהיו בין הנגן
   לתרגול אינם בקובץ, ולכן ירדו. */
export default function S10Targets() {
  return (
    <section className="section section--paper" id={tg.id} aria-labelledby="ch3-tg-title">
      <div className="container">
        <header className="s3head">
          <h2 className="section-title" id="ch3-tg-title">
            {tg.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        <div className="s3blocks">
          <div className="videoWrap">
            <VideoPlaceholder video={tg.video} />
          </div>

          <div>
            <h3 className="s3sub">{tg.exercise.title}</h3>
            <span className="gold-rule gold-rule--sm" aria-hidden="true" />
            <p className="lead" style={{ maxWidth: '880px' }}>
              {tg.exercise.intro}
            </p>
            <div style={{ marginTop: '18px' }}>
              <ScenarioPicker scenarios={tg.exercise.scenarios} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
