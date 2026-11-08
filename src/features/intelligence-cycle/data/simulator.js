/* "בונים תמונה מודיעינית" — סימולטור מעגל המודיעין (פרק 1).

   תוספת ללומדה ולא שקף מן המקור: הטקסטים כאן נכתבו לסימולטור ואינם
   בתמלול המארז, ולכן הם בקובץ נפרד ולא ב-chapter-1.js (check-content.mjs
   בודק את קובצי הפרקים מול ה-PPTX). המסך נכנס לעמוד אחרי מסך המקור
   שב-SIMULATOR_AFTER (CycleChapterPage.jsx).

   התרחיש בדיוני וכללי: אין בו שמות של מדינות, ארגונים, יחידות או אירועים.

   הזירה: רינדור איכותי של לוח המפה (assets/terrain-base.webp) ומעליו
   שכבות SVG/HTML — סמנים, אזורים, צירים ואפקטים (TerrainScene.jsx).

   משוב בשלוש דרגות (fit): 'good' — מתאים ומקדם; 'weak' — חלקי; 'off' — לא
   עונה על הצורך. הבחירות משפיעות קדימה: השאלות קובעות אילו מקורות
   נדרשים, והמקורות שנבחרו מלווים את הידיעות בשלב המחקר. */

export const simulatorScreen = { id: 'icy1-sim', kind: 'simulator', nav: 'בונים תמונה מודיעינית' }
export const SIMULATOR_AFTER = 'icy1-s17'
export const PRACTICE_TARGET = 'icy1-s18'

/* ---------- הזירה ----------
   רינדור של לוח המפה (assets/terrain-base.webp, 2150×1510) ומעליו שכבות
   SVG/HTML. כל המיקומים באחוזים מרוחב התמונה ומגובהה: at — נקודת הסמן
   (קצה הסיכה), zones — מצולעי אזורי המידע, route — ציר התנועה הראשי. */
export const pois = {
  1: { at: [50.6, 41.8], name: 'העיירה בצומת הדרכים' },
  2: { at: [69.5, 37.6], name: 'העיר והנמל' },
  3: { at: [37.7, 51.8], name: 'השדות והיער בדרום־מערב' },
  4: { at: [60, 56], name: 'המפרץ וחוף הים' },
  5: { at: [41.2, 21.7], name: 'העמק בשולי ההרים' },
}

/* tone — זהב למוקדי פעילות ושינוי, טורקיז לאזורי עניין ואיסוף */
export const zones = {
  Zone_Activity: { tone: 'gold', points: [[58.7, 25.8], [78.7, 23.3], [78.1, 45.9], [58.7, 47.6]] },
  Zone_Change_Harbor: { tone: 'gold', points: [[69.3, 30.9], [81.6, 31.7], [80.4, 47.6], [65.7, 45.9]] },
  Zone_Interest_North: { tone: 'teal', points: [[36.4, 15.8], [49.9, 15], [48.7, 29.2], [35.7, 31.7]] },
  Zone_Interest_South: { tone: 'teal', points: [[31.7, 45.9], [47, 44.3], [45.1, 59.3], [29.8, 61]] },
  Zone_Collection_Coast: { tone: 'teal', points: [[56.4, 49.3], [68.1, 47.6], [67.5, 61], [55.7, 62.7]] },
}

export const route = [[25.9, 63.5], [34.2, 57.7], [42.4, 47.6], [50.6, 41.8], [58.3, 39.2], [66.5, 37.6], [74.2, 35.9]]

export const arena = {
  label: 'זירה בדיונית — לוח מפה תלת־ממדי המשמש לתרגול שלבי מעגל המודיעין',
  legend: {
    activity: 'מוקד פעילות',
    interest: 'אזור עניין',
    route: 'ציר תנועה',
  },
}

/* ---------- פתיחה ---------- */
export const brief = {
  eyebrow: 'סימולטור אינטראקטיבי',
  title: 'בונים תמונה מודיעינית',
  /* כותרת לוח המשימה במסך הפתיחה — שונה מכותרת הסימולטור שמעליו */
  panelTitle: 'המשימה שלכם',
  /* שורות קצרות, כל משפט בשורה משלו */
  text: ['בתחילת התרגיל תקבלו תמונת מצב ראשונית.', 'בכל שלב במעגל המודיעין תקבלו החלטות שישפיעו על התמונה שתיבנה.'],
  scenarioLabel: 'תמונת המצב הראשונית',
  scenario: ['התבוננו בזירה ובמוקדים המסומנים.', 'בשלב הבא תתחילו להגדיר מה אתם צריכים לדעת.'],
  start: 'התחלת המשימה',
  /* אחרי יציאה מן המסך המלא באמצע התרגיל */
  resume: 'חזרה לסימולטור',
  inProgress: (label) => `התרגיל בעיצומו — השלב הנוכחי: ${label}.`,
}

/* ---------- ארבעת השלבים: מה המשימה, מה עושים, למה זה חשוב ---------- */
export const stages = [
  {
    id: 'planning',
    label: 'תכנון והכוונה',
    title: 'המשימה שלכם',
    task: 'בחרו 3 שאלות מרכזיות שיכוונו את האיסוף בשלב הבא.',
    todo: 'בחרו את שלוש השאלות המרכזיות שיעזרו לכם להבין את המצב ולכוון את המשך האיסוף.',
    why: 'השאלות שתבחרו ישפיעו על המידע שיוצג לכם בשלב הבא.',
  },
  {
    id: 'collection',
    label: 'איסוף',
    title: 'איך נאסוף את המידע?',
    task: 'להחליט מאיפה משיגים את המידע.',
    todo: 'לכל שאלה שבחרתם, בחרו את מקור המידע שיענה עליה הכי טוב.',
    why: 'אף מקור אינו מראה לבדו את המציאות כולה — המקור קובע מה תדעו.',
  },
  {
    id: 'research',
    label: 'מחקר והערכה',
    title: 'בניית תמונת המצב',
    task: 'חברו בין הידיעות, המקומות והמסקנות כדי להבין מה מתרחש בזירה.',
    todo: 'לכל ידיעה: אתרו את המוקד שהיא נוגעת לו ובחרו מה אפשר להסיק ממנה; בסוף בחרו את ההשערה הנתמכת ביותר.',
    why: 'ידיעה בודדת אינה תמונת מצב: רק החיבור בין הידיעות, המקומות והקשרים ביניהן מאפשר הערכה.',
  },
  {
    id: 'dissemination',
    label: 'הפצה והנגשה',
    title: 'כיצד נעביר את המידע?',
    task: 'להעביר את התוצר הנכון לצרכן הנכון.',
    todo: 'התאימו לכל צרכן את התוצר המתאים לצורך שלו.',
    why: 'מידע שמגיע באיחור, או בצורה לא מתאימה — לא משפיע על ההחלטה.',
  },
]

/* ---------- שלב 1 — תכנון והכוונה ----------
   חמישה כרטיסי שאלה. title — שם הכרטיס; text — השאלה עצמה; fit — האם
   השאלה משרתת את הצורך בתרחיש (שלוש מרכזיות, שתיים חלקיות); poi — המוקד
   שמודגש על הזירה כשהכרטיס נבחר; zone — אזור המידע שנדלק (מיפוי קבוע). */
export const planning = {
  required: 3,
  questions: [
    { id: 'change', title: 'שינוי במרחב', text: 'מה השתנה באזור?', fit: 'good', poi: 2, zone: 'Zone_Change_Harbor' },
    { id: 'capability', title: 'יכולות הגורם', text: 'אילו יכולות עומדות לרשותו?', fit: 'good', poi: 5, zone: 'Zone_Interest_North' },
    { id: 'next', title: 'הערכת המשך', text: 'מה צפוי להתרחש בהמשך?', fit: 'good', poi: 4, zone: 'Zone_Collection_Coast' },
    { id: 'infra', title: 'תשתיות', text: 'מה מצב התשתיות באזור?', fit: 'weak', poi: 3, zone: 'Zone_Interest_South' },
    { id: 'terrain', title: 'מאפייני השטח', text: 'מהם מאפייני הסביבה שמשפיעים על הפעילות?', fit: 'weak', poi: 1, zone: null },
  ],
  heading: 'בחרו 3 שאלות',
  confirm: 'אישור השאלות והמשך לאיסוף',
  counter: (n, total) => `${n} מתוך ${total} נבחרו`,
  limit: 'ניתן לבחור עד 3 שאלות מרכזיות.',
  needMore: (missing) => (missing === 1 ? 'בחרו עוד שאלה אחת.' : `בחרו עוד ${missing} שאלות.`),
  pinLabel: (n) => `מוקד ${n} בזירה`,
  feedback: {
    good: 'הבחירה שלכם מתאימה לצורך המודיעיני ומקדמת את בניית תמונת המצב. השאלות האלה יקבעו אילו מקורות יופעלו.',
    weak: 'רוב השאלות שבחרתם מכוונות היטב. שאלות על תשתיות או על מאפייני השטח יתרמו רק מידע חלקי להבנת השינוי — שימו לב לכך בשלב האיסוף.',
  },
}

/* ---------- שלב 2 — איסוף ----------
   fit — לכל שאלה, עד כמה המקור עונה עליה; שאלה שאינה ברשימה — 'off'.
   effect — מה הזירה מציגה כשהמקור נבחר: cone (שדה ראייה), sweep (סריקה
   מהאוויר), pin (סמן), rings (טבעות אות), outline (מתאר אזור), grid (רשת
   חיישנים). evidence — הידיעות (research.items) שהמקור מספק: בשלב המחקר
   הידיעה מוצגת עם סמל המקור שנבחר, אם הוא מספק אותה. */
export const collection = {
  sources: [
    { id: 'observation', title: 'תצפית', icon: 'eye', effect: 'cone', fit: { change: 'good', infra: 'weak', terrain: 'good' }, evidence: ['vehicles', 'linked'] },
    { id: 'aerial', title: 'צילום אווירי', icon: 'plane', effect: 'sweep', fit: { change: 'good', infra: 'good', terrain: 'good', capability: 'weak' }, evidence: ['vehicles', 'linked'] },
    { id: 'field', title: 'דיווח שטח', icon: 'flag', effect: 'pin', fit: { change: 'weak', next: 'weak', infra: 'weak' }, evidence: ['staffing', 'linked'] },
    { id: 'human', title: 'מקור אנושי', icon: 'people', effect: 'pin', fit: { capability: 'good', next: 'good', change: 'weak' }, evidence: ['staffing', 'preparing'] },
    { id: 'open', title: 'מידע גלוי', icon: 'news', effect: 'outline', fit: { change: 'weak', capability: 'weak', next: 'weak', infra: 'weak', terrain: 'weak' }, evidence: ['expansion'] },
    { id: 'signals', title: 'תקשורת', icon: 'antenna', effect: 'rings', fit: { change: 'good', next: 'good', capability: 'weak' }, evidence: ['comms', 'preparing'] },
    { id: 'sensors', title: 'חיישנים', icon: 'radar', effect: 'grid', fit: { change: 'weak', terrain: 'weak' }, evidence: ['vehicles'] },
  ],
  pick: 'בחרו מקור לשאלה',
  change: 'החלפת מקור',
  sourcesFor: (q) => `מקורות אפשריים עבור: „${q}”`,
  confirm: 'הפעלת המקורות',
  needAll: (missing) => (missing === 1 ? 'בחרו מקור לשאלה אחת נוספת.' : `בחרו מקור לעוד ${missing} שאלות.`),
  perQuestion: {
    good: 'המקור מתאים לשאלה ומקדם את בניית תמונת המצב.',
    weak: 'המקור שבחרתם מספק מידע חלקי בלבד. נסו לחשוב איזה מקור יכול להשלים את הפער.',
    off: 'הבחירה אינה עונה על השאלה שהוגדרה. נסו מקור מידע אחר.',
  },
  feedback: {
    good: 'הפעלתם מקורות שמשלימים זה את זה: תצפית, מידע על כוונות ומידע על שינוי. הידיעות שייאספו יאפשרו הערכה מבוססת.',
    weak: 'המקורות הופעלו, אך חלקם יספקו מידע חלקי בלבד. בשלב המחקר תראו אילו פערים נשארו פתוחים.',
    off: 'אחד המקורות אינו עונה על השאלה שלו. החליפו אותו לפני שממשיכים.',
  },
}

/* ---------- שלב 3 — מחקר והערכה: "בניית תמונת המצב" ----------
   שש ידיעות בסדר קבוע (הטקסטים — מאגר הידיעות של הסימולטור). בכל סבב
   הלומדת מאתרת לאיזה מוקד בזירה הידיעה נוגעת (location) ובוחרת מה אפשר
   להסיק ממנה (conclusions); אחרי כולן — ההשערה המסכמת והידיעות שתומכות בה.

   locations — המוקדים שאפשר לבחור: המוקדים הממוספרים שבזירה (pois) וציר
     התנועה; אין מוקדים חדשים.
   item.location — המוקד הנכון; item.options — שלושת המוקדים שמוצגים, בסדר
     שבו הם מוצגים (הנכון במקום אחר בכל ידיעה).
   item.source — המקור שמוצג ליד הידיעה; אם אחד המקורות שנבחרו בשלב 2
     מספק אותה (collection.sources[].evidence) — מוצג הוא. null — פער מידע.
   item.layer — השכבה שהידיעה מוסיפה לזירה כשהיא מושלמת ונשארת עד הסוף:
     focus (מוקד שנבדק), zone (אזור מידע נדלק), link (קשר בין שני מוקדים),
     probe (אזור הדורש בירור); route — הציר נדלק גם הוא.
   item.supports — האם הידיעה תומכת בהשערה המסתברת (final.supported).
   item.off — המשוב כשהמסקנה שנבחרה שגויה (המוקד נכון). המשוב למסקנה
     הנכונה כתוב עליה. */
export const research = {
  locations: {
    town: { name: pois[1].name, poi: 1 },
    harbor: { name: pois[2].name, poi: 2, zone: 'Zone_Change_Harbor' },
    south: { name: pois[3].name, poi: 3, zone: 'Zone_Interest_South' },
    coast: { name: pois[4].name, poi: 4, zone: 'Zone_Collection_Coast' },
    valley: { name: pois[5].name, poi: 5, zone: 'Zone_Interest_North' },
    route: { name: 'ציר התנועה', route: true, at: [34.2, 57.7] },
  },
  items: [
    {
      id: 'vehicles',
      text: 'שלושה כלי רכב נצפו נכנסים לאזור הנמל במהלך הלילה.',
      short: 'כלי רכב נכנסים לנמל בלילה',
      source: 'observation',
      location: 'harbor',
      options: ['coast', 'harbor', 'route'],
      layer: { kind: 'focus', poi: 2, route: true },
      supports: true,
      conclusions: [
        { id: 'pattern', text: 'ייתכן שהתנועה הלילית מעידה על שינוי בדפוס הפעילות בנמל.', correct: true, feedback: 'נכון. התנועה נצפתה — זו עובדה; השינוי בדפוס הוא מה שאפשר להסיק ממנה, ועדיין לא ידוע מה מטרתו.' },
        { id: 'proof', text: 'כלי הרכב מוכיחים שמועבר ציוד דרך הנמל.', correct: false },
        { id: 'none', text: 'תנועת כלי רכב בלילה היא שגרה ואין לה משמעות.', correct: false },
      ],
      off: 'שימו לב: הידיעה מתארת תנועה שנצפתה בלילה — לא את מטרתה. נסו לבחור מסקנה שאינה קובעת יותר ממה שהמידע מאפשר.',
    },
    {
      id: 'staffing',
      text: 'מקור בשטח מדווח על תגבור כוח אדם במחסני הנמל.',
      short: 'תגבור כוח אדם במחסני הנמל',
      source: 'field',
      location: 'harbor',
      options: ['harbor', 'valley', 'route'],
      layer: { kind: 'zone', zone: 'Zone_Change_Harbor' },
      supports: true,
      conclusions: [
        { id: 'routine', text: 'הנמל חזר בוודאות לפעילות רגילה.', correct: false },
        { id: 'prep', text: 'ייתכן שמתבצעת הכנה לפעילות בנמל.', correct: true, feedback: 'נכון. הידיעה מחזקת את האפשרות שמתבצעת הכנה לפעילות, אך עדיין אינה מוכיחה מה מטרתה.' },
        { id: 'unrelated', text: 'אין קשר בין כוח האדם לפעילות בנמל.', correct: false },
      ],
      off: 'שימו לב: הידיעה מצביעה על שינוי בכמות כוח האדם. נסו לבחור מסקנה שאינה קובעת יותר ממה שהמידע מאפשר.',
    },
    {
      id: 'comms',
      text: 'נרשמה עלייה ניכרת בהיקף התקשורת סביב הנמל.',
      short: 'עלייה בהיקף התקשורת סביב הנמל',
      source: 'signals',
      location: 'harbor',
      options: ['town', 'coast', 'harbor'],
      layer: { kind: 'zone', zone: 'Zone_Activity' },
      supports: true,
      conclusions: [
        { id: 'soon', text: 'העלייה בתקשורת מוכיחה שהפעילות תתרחש בימים הקרובים.', correct: false },
        { id: 'noise', text: 'עלייה בתקשורת היא תופעה שגרתית ואינה מלמדת דבר.', correct: false },
        { id: 'linked', text: 'סביר שהעלייה בתקשורת קשורה לשינוי בדפוס הפעילות שנצפה בנמל.', correct: true, feedback: 'נכון. הידיעה מתחברת לידיעות הקודמות מאותו מוקד — זהו קשר שזוהה, ועדיין לא לוח זמנים.' },
      ],
      off: 'שימו לב: הידיעה מצביעה על עלייה בהיקף התקשורת — לא על מועד. נסו מסקנה שמחברת אותה לידיעות האחרות בלי לקבוע יותר ממה שהמידע מאפשר.',
    },
    {
      id: 'storage',
      text: 'מסמך תכנון מתאר הגדלה של קיבולת האחסון.',
      short: 'מסמך תכנון: הגדלת קיבולת האחסון',
      source: 'human',
      location: 'valley',
      options: ['valley', 'south', 'harbor'],
      layer: { kind: 'link', from: 5, to: 2 },
      supports: true,
      conclusions: [
        { id: 'capacity', text: 'ייתכן שהגורם נערך לקלוט ציוד נוסף, וייתכן שיש קשר לפעילות בנמל.', correct: true, feedback: 'נכון. הגדלת האחסון בעמק מתחברת לפעילות בנמל — קשר בין שני מוקדים, שעדיין טעון אימות.' },
        { id: 'certain', text: 'המסמך מוכיח שהציוד כבר הגיע לעמק.', correct: false },
        { id: 'civil', text: 'מדובר בתכנון אזרחי שאינו קשור לזירה.', correct: false },
      ],
      off: 'שימו לב: מסמך תכנון מתאר כוונה, לא ביצוע. נסו לבחור מסקנה שאינה קובעת יותר ממה שהמידע מאפשר.',
    },
    {
      id: 'expansion',
      text: 'פורסם כי הנמל צפוי להתרחב בחודשים הקרובים.',
      short: 'פרסום על הרחבת הנמל',
      source: 'open',
      location: 'coast',
      options: ['route', 'coast', 'town'],
      layer: { kind: 'focus', poi: 4 },
      supports: false,
      conclusions: [
        { id: 'explains', text: 'ההרחבה מסבירה בוודאות את כל הפעילות שנצפתה.', correct: false },
        { id: 'alt', text: 'ייתכן שחלק מן הפעילות קשור להרחבה המתוכננת — הסבר חלופי שיש לבדוק.', correct: true, feedback: 'נכון. מידע גלוי מציע הסבר חלופי; תמונת מצב טובה מחזיקה גם אותו, עד שהידיעות האחרות יאשרו או ישללו אותו.' },
        { id: 'ignore', text: 'מידע גלוי אינו רלוונטי להערכה.', correct: false },
      ],
      off: 'שימו לב: פרסום על הרחבה עתידית אינו מסביר תנועה לילית ותגבור עכשיו — אך גם אינו חסר ערך. נסו מסקנה זהירה יותר.',
    },
    {
      id: 'access',
      text: 'אין מידע עדכני על מצב הדרכים והגשרים המובילים לנמל.',
      short: 'מצב הדרכים לנמל — פער מידע',
      source: null,
      location: 'route',
      options: ['harbor', 'route', 'valley'],
      layer: { kind: 'probe', zone: 'Zone_Interest_South', route: true },
      supports: false,
      conclusions: [
        { id: 'blocked', text: 'הדרכים אינן עבירות, ולכן לא תתאפשר העברת ציוד.', correct: false },
        { id: 'assume', text: 'אפשר להניח שהדרכים תקינות ולהמשיך בלי לבדוק.', correct: false },
        { id: 'gap', text: 'לא ניתן להסיק מסקנה — זהו פער מידע שדורש בירור.', correct: true, feedback: 'נכון. היעדר מידע אינו מידע: ציר התנועה מסומן כאזור הדורש בירור, והפער הזה יוצג למקבל ההחלטות.' },
      ],
      off: 'שימו לב: הידיעה אומרת שאין מידע — לא שהדרכים פתוחות או סגורות. נסו לבחור מסקנה שמכירה בפער.',
    },
  ],
  counter: (n, total) => `ידיעה ${n} מתוך ${total}`,
  trackLabel: (done, total) => `${done} מתוך ${total} ידיעות הושלמו`,
  locate: 'על איזה מוקד בזירה הידיעה משפיעה?',
  infer: 'מה ניתן להסיק מהידיעה?',
  check: 'בדיקת הבחירה',
  next: 'לידיעה הבאה',
  toFinal: 'לסיכום תמונת המצב',
  needLocation: 'בחרו מוקד בזירה.',
  needConclusion: 'בחרו מסקנה.',
  locationOff: 'שימו לב: בדקו שוב איזה מקום מוזכר בידיעה — המוקד שנבחר אינו המוקד שהיא נוגעת לו.',
  gapSource: 'פער מידע',
  sourceLabel: (name) => `מקור: ${name}`,
  pinLabel: (n) => `מוקד ${n} בזירה`,
  final: {
    title: 'מהי תמונת המצב המסתברת?',
    help: 'בחרו את ההשערה הנתמכת ביותר על בסיס הידיעות שאספתם.',
    hypotheses: [
      { id: 'transfer', text: 'מתבצעת הכנה להעברת ציוד דרך הנמל.' },
      { id: 'routine', text: 'מדובר בפעילות שגרתית בלבד.' },
      { id: 'diversion', text: 'הפעילות בנמל משמשת פעולת הסחה.' },
    ],
    supported: 'transfer',
    supportTitle: 'אילו ידיעות תומכות בהשערה?',
    minSupport: 3,
    check: 'בדיקת תמונת המצב',
    needHypothesis: 'בחרו השערה.',
    needSupport: 'סמנו את הידיעות התומכות.',
    feedback: {
      mixed: 'חלק מהידיעות שסומנו אינן תומכות ישירות בהשערה. חזרו למפה ובדקו אילו קשרים זוהו.',
      few: 'ההשערה נתמכת, אך סומנו מעט ידיעות. בדקו בזירה אילו עוד קשרים זוהו וסמנו גם אותם.',
      routine: 'ההשערה הזו מתעלמת מן העובדות: תגבור, תנועה ועלייה בתקשורת אינם שגרה. חזרו לקשרים שזוהו בזירה.',
      diversion: 'הידיעות שנאספו אינן מצביעות על יעד אחר שממנו מסיטים את תשומת הלב — ההשערה קובעת יותר ממה שהן מאפשרות.',
    },
  },
  complete: {
    title: 'תמונת המצב הושלמה',
    text: 'חיברתם בין מספר ידיעות, זיהיתם את הקשרים ביניהן ובניתם הערכה מודיעינית.',
    flow: ['ידיעות', 'קשרים', 'מסקנה', 'תמונת מצב'],
    next: 'המשך להפצה והנגשה',
    supportCount: (n) => (n === 1 ? 'ידיעה תומכת אחת' : `${n} ידיעות תומכות`),
  },
  legend: { focus: 'מוקד שנבדק', link: 'קשר שזוהה', probe: 'אזור הדורש בירור' },
}

/* ---------- שלב 4 — הפצה והנגשה ---------- */
export const dissemination = {
  consumers: [
    { id: 'commander', text: 'מפקד שצריך החלטה מיידית', fit: { alert: 'good', picture: 'weak' } },
    { id: 'planners', text: 'צוות תכנון', fit: { map: 'good', picture: 'weak' } },
    { id: 'unit', text: 'יחידת מודיעין נוספת', fit: { report: 'good', picture: 'weak' } },
    { id: 'field', text: 'כוח הפועל בשטח', fit: { brief: 'good', alert: 'weak' } },
  ],
  products: [
    { id: 'alert', text: 'התרעה קצרה' },
    { id: 'map', text: 'מפה מעודכנת' },
    { id: 'report', text: 'דו״ח' },
    { id: 'picture', text: 'תמונת מצב' },
    { id: 'brief', text: 'תדריך' },
  ],
  placeholder: 'בחרו תוצר',
  productsLabel: 'תוצרים אפשריים',
  confirm: 'העברת התוצרים',
  needAll: (missing) => (missing === 1 ? 'בחרו תוצר לצרכן אחד נוסף.' : `בחרו תוצר לעוד ${missing} צרכנים.`),
  perConsumer: {
    good: 'התוצר מתאים לצורך של הצרכן.',
    weak: 'התוצר מתאים חלקית — הצרכן יקבל את המידע, אך לא בצורה הנוחה לו.',
    off: 'התוצר אינו מתאים לצורך של הצרכן. חשבו מה הוא צריך כדי לפעול.',
  },
  feedback: {
    good: 'כל צרכן קיבל את המידע בזמן ובצורה המתאימה לו. התוצרים נושאים את ההערכה שגיבשתם — וגם את הפער שנשאר.',
    weak: 'התוצרים הועברו, אך חלקם אינם בצורה הנוחה ביותר לצרכן. מידע נכון בפורמט לא מתאים מאבד מערכו.',
    off: 'אחד התוצרים אינו מתאים לצרכן שלו. החליפו אותו לפני ההעברה.',
  },
  carries: 'התוצר נושא את ההערכה:',
}

/* ---------- סיכום ---------- */
export const summary = {
  title: 'בנינו תמונה מודיעינית',
  sections: { questions: 'השאלות שנבחרו', sources: 'המקורות שהופעלו', conclusion: 'המסקנה', products: 'התוצרים שהופצו' },
  loop: 'הפצת התוצר אינה סוף התהליך: שאלה חדשה ממקבל ההחלטות תחזיר את המערכת לתכנון, לאיסוף ולמחקר נוסף.',
  finish: 'סיום התרגיל',
  finished: 'התרגיל הושלם.',
  again: 'נסו שוב',
  toPractice: 'המשיכו לתרגול המסכם',
  score: (good, total) => `${good} מתוך ${total} החלטות התאימו במלואן לצורך.`,
}

/* ---------- מילות הממשק ---------- */
export const simUi = {
  progressLabel: 'שלבי הסימולטור',
  stateDone: 'הושלם',
  stateCurrent: 'השלב הנוכחי',
  stateLocked: 'טרם נפתח',
  taskLabel: 'המשימה',
  whyLabel: 'למה זה חשוב?',
  reviewNote: 'זהו שלב שכבר השלמתם. הבחירות שלכם מוצגות לצפייה בלבד.',
  backTo: (label) => `חזרה לשלב הנוכחי: ${label}`,
  backToSummary: 'חזרה לסיכום',
  nextStage: (label) => `המשך לשלב הבא: ${label}`,
  toSummary: 'לסיכום',
  good: 'מתאים',
  weak: 'חלקי',
  off: 'לא מתאים',
  reset: 'איפוס התרגיל',
  exit: 'יציאה מהסימולטור',
  resetTitle: 'לאפס את התרגיל?',
  resetBody: 'כל הבחירות וההתקדמות בסימולטור יימחקו, והתרגיל יתחיל מחדש.',
  resetConfirm: 'כן, לאפס',
  resetCancel: 'ביטול',
  resetDone: 'התרגיל אופס.',
  mapCaption: {
    brief: 'הזירה במבט כללי: חמישה מוקדים, והעיר והנמל במזרח.',
    planning: 'כל שאלה שנבחרת מדגישה את המוקד שאליו היא נוגעת.',
    collection: 'כל מקור שנבחר מציג על הזירה מה הוא מכסה.',
    research: 'כל ידיעה שהושלמה מוסיפה שכבה לזירה — מוקד שנבדק, קשר שזוהה או אזור הדורש בירור — וכך נבנית תמונת המצב.',
    dissemination: 'תמונת המצב המעודכנת — זו שמועברת לצרכנים.',
    summary: 'תמונת המצב הסופית.',
  },
}
