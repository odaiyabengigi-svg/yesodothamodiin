/* מילות הממשק של הלומדה — כפתורים, מצבים ותוויות נגישות. אינן תוכן מן
   המצגת, ולכן הן כאן ולא בקובצי הפרקים (בדיקת התוכן אינה חלה עליהן).
   הניסוחים זהים ככל האפשר לאלה של שתי הלומדות האחרות באתר. */
export const ui = {
  chapterLabel: (n) => `פרק ${n}`,
  chaptersCount: '3 פרקים',
  scrollToChapters: 'גלילה לאזור הפרקים',
  scrollToContent: 'גלילה לתוכן הפרק',
  status: { none: 'טרם התחיל', progress: 'בתהליך', done: 'הושלם' },

  navLabel: 'ניווט בלומדה',
  navTitle: 'תוכן הפרק',
  navTopics: 'נושאי הפרק',
  navOpen: 'פתיחת התפריט',
  navClose: 'סגירת התפריט',
  navCollapse: 'צמצום התפריט',
  navExpand: 'פתיחת התפריט',
  backToSelect: 'לבחירת לומדה',
  toCourse: 'חזרה למסך הפרקים',

  videoPending: 'הסרטון יתווסף בהמשך',
  scrollOn: 'גללו להמשך',
  toPrinciplesContent: 'המשך לתוכן ארבעת עקרונות הביטחון',
  videoUntitled: 'סרטון',

  check: 'בדיקה',
  correct: 'תשובה נכונה',
  incorrect: 'לא מדויק',
  saved: 'הבחירה נשמרה',
  answerAllFirst: 'ענו על כל הפריטים כדי להמשיך',
  correctAnswer: 'התשובה:',
  yourAnswer: 'בחרתם:',
  prev: 'הקודם',
  next: 'הבא',
  prevQuestion: 'לשאלה הקודמת',
  nextQuestion: 'לשאלה הבאה',
  finish: 'סיום התרגול',
  backToQuestions: 'חזרה לשאלות',
  questionOf: (i, n) => `שאלה ${i} מתוך ${n}`,
  unanswered: (nums) =>
    nums.length === 1 ? `נשארה שאלה ${nums[0]} — ענו עליה לפני הסיום.` : `נשארו שאלות ${nums.join(', ')} — ענו עליהן לפני הסיום.`,
  pageOf: (i, n) => `חלק ${i} מתוך ${n}`,
  /* מונה של תרגול מדורג. label הוא כותרת העמודה שבמצגת ("היגד", "נוסח
     ההתרעה") — כך המונה נשען על המילה של המקור ולא על מילה חדשה */
  itemOf: (label, i, n) => `${label} ${i} מתוך ${n}`,
  taskOf: (i, n) => `משימה ${i} מתוך ${n}`,
  answeredOf: (i, n) => `נענו ${i} מתוך ${n}`,
  stageOf: (i, n) => `שלב ${i} מתוך ${n}`,
  rowsDoneOf: (i, n) => `הושלמו ${i} מתוך ${n} היגדים`,
  tryAgain: 'נסו שוב',
  allCorrect: 'כל התשובות נכונות',
  /* תיאורי תמונות (alt) — אינם טקסט מן המצגת */
  altIntro: 'המחשה: מפת ישראל זוהרת מן האוויר, וקווי אור שמחברים אותה אל נקודות באזור',
  casesOpened: (i, n) => `נפתחו ${i} מתוך ${n} אירועים`,
  caseRead: 'נקרא',
  closeCase: 'סגירת האירוע',
  chooseItem: 'בחרו פריט כדי לקרוא עליו',
  reveal: 'הצגת התשובה',
  writeFirst: 'כתבו תשובה כדי להציג את ההסבר',
  yourText: 'התשובה שלכם',
  reasonsFirst: 'בחרו סוג סימן לכל פעולה ונמקו את בחירתכם לפני הבדיקה',
  tableScroll: 'טבלה — ניתן לגלול לרוחב',

  nextChapter: 'הפרק הבא',
  toChapter: (n) => `מעבר לפרק ${n}`,
  courseEnd: 'סיום הלומדה',
  pendingTitle: 'להשלמת הפרק נותרו תרגולים:',
  chapterDone: 'הפרק הושלם',
}
