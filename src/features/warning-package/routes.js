import { siteRoutes } from '../../shell/siteRoutes'

/* נתיבי לומדת "מארז התרעה": עמוד הכניסה, ופרק לפי ה-slug שלו
   (introduction / foundations / research) */
export const warningRoutes = {
  home: siteRoutes.warning,
  chapterPattern: `${siteRoutes.warning}/:slug`,
  chapter: (slug) => `${siteRoutes.warning}/${slug}`,
}
