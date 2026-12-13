import { VideoArea } from '../../components/parts'

/* ---------- שורת סרטון: הסרטון בעמודה רחבה, ולצדו עמודה צרה ----------
   אותה תבנית לשלושת הסרטונים של הפרק. העמודה הצרה מחזיקה את מה שבא אחרי
   הסרטון באותו מקטע (פסקת פתיחה) או המחשה משלימה — כך הסרטון אינו נפרס
   לבדו על כל רוחב התוכן ואינו דוחק את שאר המקטע אל מחוץ למסך. */
export default function VideoRow({ title, slide, children }) {
  return (
    <div className={`c2-vrow${children ? '' : ' c2-vrow--solo'}`}>
      <div className="c2-vrow__video">
        <VideoArea title={title} slide={slide} />
      </div>
      {children ? <div className="c2-vrow__side">{children}</div> : null}
    </div>
  )
}
