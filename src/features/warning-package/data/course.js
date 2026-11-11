/* לומדת "מארז התרעה" — מידע כללי על הלומדה ועל שלושת פרקיה.

   מקור התוכן: "מארז התרעה.pptx" (78 שקפים). הטקסט של כל פרק נמצא
   ב-chapter-N.js, מילה במילה מן המצגת.

   required — התרגולים שיש להשלים כדי שהפרק ייחשב "הושלם" (יחד עם הגעה
   לסוף הפרק). המזהים הם אלה שהתרגולים עצמם מסמנים ב-markDone. */

export const PROGRESS_KEY = 'warning-package-progress'

export const warningCourse = {
  id: 'warning-package',
  title: 'מארז התרעה',
  chapters: [
    {
      n: 1,
      id: 'warning-introduction',
      slug: 'introduction',
      title: 'מבוא להתרעה',
      slides: [1, 28],
      required: ['c1-principles-quiz', 'c1-types-quiz', 'c1-cases', 'c1-oct7-a', 'c1-oct7-b', 'c1-oct7-c'],
    },
    {
      n: 2,
      id: 'warning-foundations',
      slug: 'foundations',
      title: 'יסודות ההתרעה',
      slides: [29, 56],
      required: ['c2-concepts', 'c2-quiz'],
    },
    {
      n: 3,
      id: 'warning-research',
      slug: 'research',
      title: 'איך חוקרים התרעה',
      slides: [57, 78],
      required: ['c3-shopping', 'c3-flight'],
    },
  ],
}

export const COURSE_TITLE = warningCourse.title
export const chapters = warningCourse.chapters
