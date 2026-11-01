/* הוויזואל של כל נושא במסך "לחצו על כל נושא להרחבה" (שקף 4), לפי המקטע
   שאליו הנושא מקשר (item.target ב-chapter-1.js). הטקסט והקישורים נשארים
   בנתוני הפרק; כאן רק תמונת האווירה, האייקון ומיקוד התמונה.

   image — תמונת אווירה בלבד, בלי טקסט. כדי להחליף תמונה מחליפים כאן את
   הנתיב (למשל ל-intro-visual.webp); שום דבר אחר בכרטיס אינו תלוי בה.
   icon — שם האייקון ב-TopicIcon (TextScreens.jsx).
   position — object-position של התמונה בחלק העליון של הכרטיס.
   tone — filter שמשווה את התמונה לשלוש האחרות (בהירות וניגודיות זהות
   בחיתוך שבכרטיס, כחול פחות רווי בתמונת ההקדמה). מעליו שכבת הצבע
   המשותפת שב-cycle.css. בהחלפת תמונה — לכייל מחדש. */
import heroVisual from '../assets/intelligence-cycle-hero.webp'

const IMAGE_DIR = `${import.meta.env.BASE_URL}images/intelligence-cycle/`

export const topicVisuals = {
  'icy1-s05': { icon: 'layers', image: heroVisual, position: '0% center', tone: 'brightness(1.3) contrast(1.1) saturate(0.72)' },
  'icy1-s08': { icon: 'compass', image: `${IMAGE_DIR}chapter-1-cycle.webp`, position: 'center', tone: 'brightness(1.3)' },
  'icy1-s18': { icon: 'analysis', image: `${IMAGE_DIR}chapter-3-research.webp`, position: 'center', tone: 'brightness(0.88) contrast(1.06)' },
  'icy1-s28': { icon: 'process', image: `${IMAGE_DIR}chapter-4-dissemination.webp`, position: '60% center', tone: 'brightness(0.97)' },
}
