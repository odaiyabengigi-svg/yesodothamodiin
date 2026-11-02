/* שני אייקונים שאין בספריית האייקונים של האתר (components/Icons) — באותה
   שפה: קו currentColor בעובי 1.6, viewBox של 24. כל השאר מן הספרייה. */

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }

const glyphs = {
  /* מידע — עיגול ו-i */
  info: (
    <>
      <circle {...P} cx="12" cy="12" r="8.5" />
      <path {...P} d="M12 11v5.5" />
      <circle cx="12" cy="7.8" r="1.1" fill="currentColor" />
    </>
  ),
  /* ידית גרירה — שש נקודות */
  grip: (
    <>
      {[8, 12, 16].flatMap((y) =>
        [9.5, 14.5].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.35" fill="currentColor" />),
      )}
    </>
  ),
}

export default function SimIcon({ name, size = 20, className }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {glyphs[name]}
    </svg>
  )
}
