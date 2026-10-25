/* אייקוני קו לחדר המחקר — באותו סגנון של אייקוני האתר (קו 1.6, קצוות
   מעוגלים, currentColor). מקומיים לפיצ'ר, כדי לא לגעת ברכיב המשותף. */
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }

const paths = {
  network: (
    <>
      <circle {...P} cx="6" cy="12" r="2.4" />
      <circle {...P} cx="17.5" cy="6" r="2.4" />
      <circle {...P} cx="17.5" cy="18" r="2.4" />
      <path {...P} d="M8.2 10.9l7.1-3.7M8.2 13.1l7.1 3.7" />
    </>
  ),
  flask: (
    <>
      <path {...P} d="M9.5 3.5h5M10.5 3.5v5.2L5.6 17.6a2 2 0 0 0 1.8 2.9h9.2a2 2 0 0 0 1.8-2.9L13.5 8.7V3.5" />
      <path {...P} d="M7.8 14h8.4" />
    </>
  ),
  people: (
    <>
      <circle {...P} cx="12" cy="8" r="3" />
      <path {...P} d="M6.5 19.5c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
      <circle {...P} cx="5.2" cy="10" r="2" />
      <circle {...P} cx="18.8" cy="10" r="2" />
      <path {...P} d="M2.6 17.5c.4-1.8 1.5-2.9 3-3.2M21.4 17.5c-.4-1.8-1.5-2.9-3-3.2" />
    </>
  ),
  atom: (
    <>
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <ellipse {...P} cx="12" cy="12" rx="9" ry="3.6" />
      <ellipse {...P} cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" />
      <ellipse {...P} cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" />
    </>
  ),
  document: (
    <>
      <path {...P} d="M7 3.5h7l3.5 3.5v13.5H7z" />
      <path {...P} d="M14 3.5V7h3.5M9.5 11h5.5M9.5 14h5.5M9.5 17h3.5" />
    </>
  ),
  coins: (
    <>
      <ellipse {...P} cx="12" cy="6.5" rx="6" ry="2.5" />
      <path {...P} d="M6 6.5v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-4M6 10.5v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-4M6 14.5v3c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-3" />
    </>
  ),
  handshake: (
    <>
      <path {...P} d="M2.5 10.5l3-3 3 1 2.5-1.5h2.5l4 3.5" />
      <path {...P} d="M21.5 10.5l-3-3-2 .5M5.5 13.5l4 4c.7.7 1.8.7 2.5 0l4.5-4.5" />
      <path {...P} d="M9 12.5l2.5 2.5M11.5 11l2.5 2.5" />
    </>
  ),
  crown: (
    <>
      <path {...P} d="M4 17.5l-1-9 5 4 4-6 4 6 5-4-1 9z" />
      <path {...P} d="M4.5 20.5h15" />
    </>
  ),
  columns: (
    <>
      <path {...P} d="M3.5 9h17L12 4z" />
      <path {...P} d="M6 9v8M10 9v8M14 9v8M18 9v8M4 20h16M5 17h14" />
    </>
  ),
  mind: (
    <>
      <path {...P} d="M14.5 20.5v-3h1.8a1.7 1.7 0 0 0 1.7-1.7v-2.3l1.6-.6-1.6-3.2C17.6 6.4 15 4 11.7 4 8 4 5 6.9 5 10.5c0 2.2 1.1 4.1 2.7 5.3v4.7" />
      <circle {...P} cx="11.6" cy="10.2" r="2" />
    </>
  ),
  check: <path {...P} d="M5 12.5l4.5 4.5L19 7.5" />,
  close: <path {...P} d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  question: (
    <>
      <path {...P} d="M9.2 9.2a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1.1-1.4 2.1v.6" />
      <circle cx="12" cy="17.6" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  arrow: <path {...P} d="M19 12H5M10.5 6.5L5 12l5.5 5.5" />,
  chevron: <path {...P} d="M6.5 9.5L12 15l5.5-5.5" />,
  mouse: (
    <>
      <rect {...P} x="7" y="3.5" width="10" height="17" rx="5" />
      <path {...P} d="M12 7v3.5" />
    </>
  ),
  layers: (
    <>
      <path {...P} d="M12 4l9 4.5-9 4.5-9-4.5z" />
      <path {...P} d="M3 12.5l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5" />
    </>
  ),
}

export default function Icon({ name, size = 22, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className}>
      {paths[name]}
    </svg>
  )
}

/* האייקון של כל תחנה */
export const STATION_ICON = { systemic: 'network', scientific: 'flask', humanistic: 'people' }
