import Hero from '../components/Hero/Hero'
import TopicCards from '../components/TopicCards/TopicCards'
import useDocumentTitle from '../hooks/useDocumentTitle'

/* דף הבית — Hero וכרטיסי הפרקים בלבד.
   אין כאן hasMotif על ה-main: מסך הפתיחה נשאר כמות שהוא. רצועת כרטיסי
   הפרקים (TopicCards) נושאת בעצמה את רקע האתר (hasMotif). */
export default function HomePage() {
  useDocumentTitle('יסודות המודיעין — קורס מתוקשב')

  return (
    <main id="main">
      <Hero />
      <TopicCards />
    </main>
  )
}
