import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import Header from './components/Header/Header'
import Footer from './components/Footer/Footer'
import ScrollToTop from './components/ScrollToTop/ScrollToTop'

import HomePage from './pages/HomePage'
import ChapterPage from './pages/ChapterPage'
import Chapter2Page from './pages/Chapter2Page'
import Chapter3Page from './pages/Chapter3Page'
import CourseSelectPage from './shell/CourseSelect/CourseSelectPage'
import SiteIntro from './shell/SiteIntro/SiteIntro'

import { routes } from './data/chapter1'
import { siteRoutes } from './shell/siteRoutes'
import { cycleRoutes } from './features/intelligence-cycle/routes'
import { warningRoutes } from './features/warning-package/routes'

/* לומדת "מעגל המודיעין" נטענת בנפרד, רק כשנכנסים אליה: הקוד והעיצוב
   שלה אינם חלק מהחבילה של "יסודות המודיעין" ואינם נטענים בעמודיה. */
const CycleHomePage = lazy(() => import('./features/intelligence-cycle/pages/CycleHomePage'))
const CycleChapterPage = lazy(() => import('./features/intelligence-cycle/pages/CycleChapterPage'))

/* לומדת "מארז התרעה" — נטענת בנפרד באותה דרך, ואינה נוגעת בשתי האחרות */
const WarningHomePage = lazy(() => import('./features/warning-package/pages/WarningHomePage'))
const WarningChapterPage = lazy(() => import('./features/warning-package/pages/WarningChapterPage'))

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        דילוג לתוכן הראשי
      </a>
      <ScrollToTop />
      <Header />
      <Suspense fallback={<main id="main" style={{ minHeight: '100vh' }} />}>
        <Routes>
          {/* מסך בחירת הלומדה הוא הכניסה לאתר; "יסודות המודיעין" עבר
              ל-/foundations ושלושת פרקיו נשארו בנתיביהם */}
          <Route path={siteRoutes.select} element={<CourseSelectPage />} />
          <Route path={siteRoutes.foundations} element={<HomePage />} />
          <Route path={routes.chapter1} element={<ChapterPage />} />
          <Route path={routes.chapter2} element={<Chapter2Page />} />
          <Route path={routes.chapter3} element={<Chapter3Page />} />
          <Route path={cycleRoutes.home} element={<CycleHomePage />} />
          <Route path={cycleRoutes.chapterPattern} element={<CycleChapterPage />} />
          <Route path={warningRoutes.home} element={<WarningHomePage />} />
          <Route path={warningRoutes.chapterPattern} element={<WarningChapterPage />} />
          <Route path="*" element={<Navigate to={siteRoutes.select} replace />} />
        </Routes>
      </Suspense>
      <Footer />
      {/* פתיח האתר — שכבה מעל מסך בחירת הלומדה, רק בטעינה של "/" */}
      <SiteIntro />
    </>
  )
}
