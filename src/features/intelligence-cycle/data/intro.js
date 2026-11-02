/* מסך "מבוא למארז מעגל המודיעין" (שקף 3, layout: 'intro' ב-chapter-1.js) —
   עיצוב בלבד. הטקסט נשאר ב-chapter-1.js כפי שהוא במקור; כאן רק מה
   שמלווה אותו.

   textIcons — אייקון לכל בלוק טקסט, לפי סדר הבלוקים בגוף המסך (שורת
     השלבים — הפס — אינה נספרת).
   stageIcons — אייקון לכל שלב בפס, לפי סדר השלבים בשורת המקור.
   השמות — מספריית האייקונים של האתר (components/Icons), או אחד משני
   האייקונים שאינם בה ומצוירים ב-IntroScreen.jsx: layers, binoculars.

   visual — המצפן והגלובוס, שחולצו מן המוקאפ ("מבוא למעגל המודיעין.png")
   עם רקע שקוף: הרקע הקרם הופרד מכל פיקסל, כך שעל רקע העמוד הוויזואל נראה
   כמו במוקאפ, והשוליים נמוגים — בלי מסגרת מרובעת. */
import compass from '../assets/intelligence-cycle-compass.webp'

export const introDesign = {
  textIcons: ['layers', 'compass', 'gear', 'people'],
  stageIcons: ['target', 'binoculars', 'chart', 'report'],
  visual: { src: compass, width: 548, height: 592 },
}
