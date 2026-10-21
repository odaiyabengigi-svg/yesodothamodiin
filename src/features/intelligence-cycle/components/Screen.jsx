import { CLASSIFICATION } from '../data/course'
import { bidi } from './Bidi'

/**
 * מסך אחד בלומדה — שקף מקור אחד, או כמה שקפים של אותו רכיב.
 *
 * בראש כל מסך סימון הסיווג שבראש השקף במקור ("- בלמ"ס -"). המסך נושא
 * את מספר השקף ב-data-source-slide; מסך שמאחד כמה שקפים נושא את כולם
 * ב-data-source-slides, וכל שלב בתוכו נושא את מספר השקף שלו.
 */
export default function Screen({ screen, titleId, label, className = '', children }) {
  const grouped = Array.isArray(screen.slides)
  return (
    <section
      id={screen.id}
      className={`icy-screen icy-screen--${screen.kind}${className ? ` ${className}` : ''}`}
      data-screen={screen.id}
      {...(grouped ? { 'data-source-slides': screen.slides.join(',') } : { 'data-source-slide': screen.slide })}
      aria-labelledby={titleId || undefined}
      aria-label={titleId ? undefined : label}
    >
      <p className="icy-class">{CLASSIFICATION}</p>
      {children}
    </section>
  )
}

/** כותרת מסך: h2 וקו הזהב שמתחתיו — אותה שפה של כותרות המקטעים באתר */
export function ScreenHead({ id, title, sub, className = '' }) {
  return (
    <header className={`icy-head${className ? ` ${className}` : ''}`}>
      <h2 className="section-title icy-title" id={id}>
        {bidi(title)}
      </h2>
      {sub ? <p className="icy-headSub">{bidi(sub)}</p> : null}
      <span className="gold-rule" aria-hidden="true" />
    </header>
  )
}
