import { siteRoutes } from '../../shell/siteRoutes'

/* נתיבי לומדת "מעגל המודיעין": מסך ארבעת הפרקים, ופרק לפי מספרו */
export const cycleRoutes = {
  home: siteRoutes.cycle,
  chapterPattern: `${siteRoutes.cycle}/:chapter`,
  chapter: (n) => `${siteRoutes.cycle}/${n}`,
}
