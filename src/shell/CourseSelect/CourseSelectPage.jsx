import { Link } from 'react-router-dom'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { motifStyle } from '../../data/backgrounds'
import { siteRoutes } from '../siteRoutes'
import CycleDiagram from '../../features/intelligence-cycle/components/CycleDiagram'
import foundations1 from '../../assets/images/תמונה פרק 1 נסיון.png'
import foundations2 from '../../assets/images/ת2.png'
import foundations3 from '../../assets/images/ת3.png'
import warningCard from '../../features/warning-package/assets/warning-card.webp'
import { IntroReplayButton } from '../SiteIntro/SiteIntro'
import './CourseSelect.css'

/* מסך בחירת הלומדה — הכניסה לאתר. שלוש לומדות, כל אחת כרטיס אחד
   שכולו קישור, בשפת כרטיסי הפרקים של דף הקורס: תמונה מקצה לקצה, הצללה
   רכה בתחתית, ועליה מספר הפרקים ושם הלומדה.

   "יסודות המודיעין" מוצג בשלושת התצלומים של שלושת פרקיו; "מעגל
   המודיעין" בתרשים המעגל מן הקובץ שלו — כל לומדה בחומר החזותי שלה. */
const COURSES = [
  {
    id: 'foundations',
    title: 'יסודות המודיעין',
    count: '3 פרקים',
    to: siteRoutes.foundations,
    photos: [foundations1, foundations2, foundations3],
  },
  {
    id: 'cycle',
    title: 'מעגל המודיעין',
    count: '4 פרקים',
    to: siteRoutes.cycle,
  },
  /* "מארז התרעה" — תמונה אחת משלו: מפת זירה כהה, שכבות מידע ואות שמתגלה */
  {
    id: 'warning',
    title: 'מארז התרעה',
    count: '3 פרקים',
    to: siteRoutes.warning,
    image: warningCard,
  },
]

export default function CourseSelectPage() {
  useDocumentTitle('יסודות המודיעין — בחירת לומדה')

  return (
    <main id="main" className="csel hasMotif" style={motifStyle('select')}>
      <div className="container csel__inner">
        <header className="csel__head">
          <h1 className="csel__title">בחירת לומדה</h1>
          <span className="gold-rule" aria-hidden="true" />
          {/* הפעלה חוזרת של פתיח האתר */}
          <IntroReplayButton className="csel__replay" />
        </header>

        <ul className="csel__grid">
          {COURSES.map((course) => (
            <li key={course.id}>
              <Link className={`csel__card csel__card--${course.id}`} to={course.to}>
                <span className="csel__media" aria-hidden="true">
                  {course.photos ? (
                    course.photos.map((src) => <img className="csel__photo" key={src} src={src} alt="" />)
                  ) : course.image ? (
                    <img className="csel__photo" src={course.image} alt="" width="1920" height="1072" />
                  ) : (
                    <CycleDiagram tone="dark" className="csel__cycle" />
                  )}
                </span>
                <span className="csel__shade" aria-hidden="true" />
                <span className="csel__body">
                  <span className="csel__name">{course.title}</span>
                  <span className="csel__count">{course.count}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
