import { Prose, SubHead } from '../../components/parts'
import { ui } from '../../data/ui'
import signsArt from '../../assets/c3-signs-model.svg'
import '../../styles/c3-signs-model.css'

/* ---------- מודל "הסימנים המעידים" (שקף 61) ----------
   שתי עמודות: מימין הכותרת והפסקאות, כפי שהן במצגת; משמאל איור — מפה
   טופוגרפית שעליה סימנים מקדימים (סימוני מיקום, אותות, נקודות מידע,
   מסלולים), שמתכנסים בתוך זכוכית מגדלת אל מטרה אחת בזהב.
   האיור הוא קובץ SVG בלי טקסט (assets/c3-signs-model.svg); את התיאור שלו
   נושא ה-alt. במסך צר האיור יורד אל מתחת לטקסט. */
export default function SignsModel({ title, paras }) {
  return (
    <div className="c3-sm">
      <div className="c3-sm__grid">
        <div className="c3-sm__text">
          <SubHead>{title}</SubHead>
          <Prose paras={paras} />
        </div>
        <figure className="c3-sm__art">
          <img src={signsArt} alt={ui.altSignsModel} width="700" height="550" loading="lazy" decoding="async" />
        </figure>
      </div>
    </div>
  )
}
