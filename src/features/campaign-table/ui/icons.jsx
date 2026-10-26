/* אייקוני קו ל"בנו את המערכה" — באותו סגנון של אייקוני האתר (קו 1.6,
   קצוות מעוגלים, currentColor). מקומיים לפיצ'ר, כדי לא לגעת ברכיב המשותף.
   האייקונים שכבר קיימים באתר (target, bounds, network, compass, check,
   clock) נלקחים מ-components/Icons. */
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }

const paths = {
  warning: (
    <>
      <path {...P} d="M12 4.2 21 19.5H3z" />
      <path {...P} d="M12 10v4.2" />
      <circle cx="12" cy="16.9" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  route: (
    <>
      <circle {...P} cx="5.5" cy="18" r="2" />
      <path {...P} d="M7.4 17.3c3.4-1.1 2.2-5.6 5.6-6.6 2.2-.6 3.6.3 5.4-1.6" />
      <path {...P} d="m15.8 6.6 3.1 1.9-1.7 3.2" />
    </>
  ),
  capabilities: (
    <>
      <circle {...P} cx="12" cy="6.5" r="2.6" />
      <circle {...P} cx="6" cy="16.5" r="2.6" />
      <circle {...P} cx="18" cy="16.5" r="2.6" />
      <path {...P} d="M10.6 8.8 7.4 14.2M13.4 8.8l3.2 5.4M8.6 16.5h6.8" />
    </>
  ),
  connections: (
    <>
      <circle {...P} cx="12" cy="12" r="2.2" />
      <circle {...P} cx="5" cy="5.5" r="1.8" />
      <circle {...P} cx="19" cy="5.5" r="1.8" />
      <circle {...P} cx="5" cy="18.5" r="1.8" />
      <circle {...P} cx="19" cy="18.5" r="1.8" />
      <path {...P} d="m6.4 6.8 4 3.6m3.2 0 4-3.6m-11.2 10.4 4-3.6m3.2 0 4 3.6" />
    </>
  ),
  lightbulb: (
    <>
      <path {...P} d="M9 17.5h6M9.8 20.5h4.4" />
      <path {...P} d="M12 3.5a5.6 5.6 0 0 0-3.4 10c.8.6 1.1 1.4 1.1 2.4v.6h4.6v-.6c0-1 .3-1.8 1.1-2.4A5.6 5.6 0 0 0 12 3.5z" />
    </>
  ),
  restart: (
    <>
      <path {...P} d="M5.5 12a6.5 6.5 0 1 0 2-4.7" />
      <path {...P} d="M5 4.5v3.8h3.8" />
    </>
  ),
  arrow: <path {...P} d="m14.5 6-6 6 6 6" />,
  arrowBack: <path {...P} d="m9.5 6 6 6-6 6" />,
  place: (
    <>
      <circle {...P} cx="12" cy="12" r="7" />
      <circle {...P} cx="12" cy="12" r="2.6" />
      <path {...P} d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
    </>
  ),
  note: (
    <>
      <path {...P} d="M14.5 4H6.2A1.7 1.7 0 0 0 4.5 5.7v12.6A1.7 1.7 0 0 0 6.2 20h11.6a1.7 1.7 0 0 0 1.7-1.7V11" />
      <path {...P} d="M8 9h4M8 12.5h6M8 16h5" />
      <path {...P} d="m18.6 3.4 2 2-6.4 6.4-2.6.6.6-2.6z" />
    </>
  ),
}

/* האיור של מסך הפתיחה: כוונת מטרה זהובה, ומשני צדיה קו מנוקד — כמו
   בתמונת הייחוס. קישוט בלבד */
export function Reticle({ className }) {
  return (
    <svg className={className} viewBox="0 0 300 130" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#c4a347" strokeLinecap="round">
        <path d="M12 65h70M218 65h70" strokeWidth="1.4" strokeDasharray="1.5 6" />
        <circle cx="150" cy="65" r="56" strokeWidth="1.2" opacity="0.45" />
        <circle cx="150" cy="65" r="44" strokeWidth="2" />
        <circle cx="150" cy="65" r="20" strokeWidth="2.4" />
        <path d="M150 4v26M150 100v26M89 65h26M185 65h26" strokeWidth="2" />
      </g>
      <circle cx="150" cy="65" r="8" fill="#c4a347" />
      <circle cx="150" cy="65" r="3.4" fill="#fbf8f1" />
      <circle cx="96" cy="65" r="3" fill="#c4a347" />
      <circle cx="204" cy="65" r="3" fill="#c4a347" />
    </svg>
  )
}

export default function Icon({ name, size = 22, className }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {paths[name] || null}
    </svg>
  )
}

export function WarningIcon({ size = 16 }) {
  return <Icon name="warning" size={size} />
}
