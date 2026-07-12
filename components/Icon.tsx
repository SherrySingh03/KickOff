export type IconName =
  | 'language'
  | 'stadium'
  | 'checkCircle'
  | 'cancelCircle'
  | 'chevronRight'
  | 'schedule'
  | 'verified'
  | 'translate'
  | 'swapHorizontal'
  | 'train'
  | 'bus'
  | 'walk'
  | 'backpack'
  | 'accessible'
  | 'parking'
  | 'gate'
  | 'info'
  | 'uTurn'
  | 'sparkle'
  | 'mic'
  | 'weatherClear'
  | 'weatherCloudy'
  | 'weatherRain'
  | 'weatherSnow'
  | 'weatherStorm'
  | 'weatherFog'
  | 'home'
  | 'map'
  | 'arrowBack'
  | 'edit'
  | 'helpingHand'
  | 'speaker'

interface IconProps {
  name: IconName
  size?: number
  className?: string
  /**
   * Accessible label for icons that carry meaning on their own (no adjacent
   * text). Must come from getUiStrings() at the call site — never a literal.
   * Omit for decorative icons paired with visible text.
   */
  label?: string
}

const paths: Record<IconName, JSX.Element> = {
  language: (
    <>
      <circle cx="12" cy="12" r="8.25" />
      <ellipse cx="12" cy="12" rx="3.4" ry="8.25" />
      <path d="M4.2 9.5h15.6M4.2 14.5h15.6" />
    </>
  ),
  stadium: (
    <>
      <rect x="3.25" y="6.5" width="17.5" height="11" rx="5.5" />
      <ellipse cx="12" cy="12" rx="5.5" ry="3.25" />
    </>
  ),
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="8.25" />
      <path d="m8.25 12.25 2.5 2.5 5-5.25" />
    </>
  ),
  cancelCircle: (
    <>
      <circle cx="12" cy="12" r="8.25" />
      <path d="m9.25 9.25 5.5 5.5M14.75 9.25l-5.5 5.5" />
    </>
  ),
  chevronRight: <path d="m9.5 5.5 7 6.5-7 6.5" />,
  schedule: (
    <>
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 7.25V12l3.5 2" />
    </>
  ),
  verified: (
    <>
      <path d="M12 3.5 18.75 6v6c0 4.25-2.85 7.1-6.75 8.5-3.9-1.4-6.75-4.25-6.75-8.5V6Z" />
      <path d="m8.75 12.25 2.4 2.4 4.35-4.9" />
    </>
  ),
  translate: (
    <>
      <rect x="3.5" y="5.5" width="17" height="12" rx="3.5" />
      <path d="M7 9.75h10M7 13.25h6.5" />
    </>
  ),
  swapHorizontal: (
    <>
      <path d="M4 8.5h14.5M15.5 5.25 18.75 8.5l-3.25 3.25" />
      <path d="M20 15.5H5.5M8.5 12.25 5.25 15.5l3.25 3.25" />
    </>
  ),
  train: (
    <>
      <rect x="5.5" y="3.75" width="13" height="13" rx="4" />
      <path d="M5.5 11.25h13M9 20.25l-2 -3M15 20.25l2 -3" />
      <circle cx="8.75" cy="14.25" r="0.75" fill="currentColor" stroke="none" />
      <circle cx="15.25" cy="14.25" r="0.75" fill="currentColor" stroke="none" />
    </>
  ),
  bus: (
    <>
      <rect x="4.25" y="4.75" width="15.5" height="12.5" rx="2.75" />
      <path d="M4.25 11h15.5M8 17.25v2M16 17.25v2" />
      <circle cx="7.75" cy="14.25" r="0.75" fill="currentColor" stroke="none" />
      <circle cx="16.25" cy="14.25" r="0.75" fill="currentColor" stroke="none" />
    </>
  ),
  walk: (
    <>
      <circle cx="12" cy="4.75" r="1.75" />
      <path d="M9.25 9.25 12 8.25l3 1.5 1.75 3M12 8.25l-1.25 5-3 2.5M11 13.25l2.75 1.5-.75 4.5" />
    </>
  ),
  backpack: (
    <>
      <path d="M8 6.5V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1.5" />
      <rect x="5.5" y="6.5" width="13" height="14" rx="3.5" />
      <path d="M9 10.5h6M8.5 20.5v-4.75a1.75 1.75 0 0 1 1.75-1.75h3.5a1.75 1.75 0 0 1 1.75 1.75V20.5" />
    </>
  ),
  accessible: (
    <>
      <circle cx="12.75" cy="4.75" r="1.6" />
      <path d="M9.5 9.25h6.75l-2 4.25 3.75 2.25M11.5 9.25v3l-3.25 6.25M10.75 13.5h5" />
      <path d="M15.25 15.5a3.75 3.75 0 1 1 -5.4 4.35" />
    </>
  ),
  parking: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M9.75 16V8h2.75a2.5 2.5 0 0 1 0 5H9.75" />
    </>
  ),
  gate: (
    <>
      <path d="M5 20V6.5L12 3.5l7 3V20" />
      <path d="M5 20h14M9 20V10M15 20V10M9 10h6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 11v5.25" />
      <circle cx="12" cy="8" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  uTurn: (
    <>
      <path d="M7 5.5v6.75a4.75 4.75 0 0 0 4.75 4.75h4.75" />
      <path d="m13.75 20 3.25-3-3.25-3" />
    </>
  ),
  sparkle: (
    <path d="M12 4.5c.55 2.75 1.4 3.6 4.15 4.15-2.75.55-3.6 1.4-4.15 4.15-.55-2.75-1.4-3.6-4.15-4.15C10.6 8.1 11.45 7.25 12 4.5ZM18.5 14c.3 1.5.77 1.97 2.27 2.27-1.5.3-1.97.77-2.27 2.27-.3-1.5-.77-1.97-2.27-2.27 1.5-.3 1.97-.77 2.27-2.27Z" />
  ),
  mic: (
    <>
      <rect x="9.25" y="3.5" width="5.5" height="10" rx="2.75" />
      <path d="M6.25 11.25a5.75 5.75 0 0 0 11.5 0M12 17v3.5" />
    </>
  ),
  weatherClear: (
    <>
      <circle cx="12" cy="12" r="4.25" />
      <path d="M12 3.5v2.25M12 18.25v2.25M4.4 12H6.65M17.35 12h2.25M6.3 6.3l1.6 1.6M16.1 16.1l1.6 1.6M17.7 6.3l-1.6 1.6M7.9 16.1l-1.6 1.6" />
    </>
  ),
  weatherCloudy: (
    <path d="M7.25 18.25a4 4 0 0 1-.5-7.97 5 5 0 0 1 9.75-1.9 4.25 4.25 0 0 1-.75 9.87Z" />
  ),
  weatherRain: (
    <>
      <path d="M7.25 14.75a4 4 0 0 1-.5-7.97 5 5 0 0 1 9.75-1.9 4.25 4.25 0 0 1-.75 9.87Z" />
      <path d="M9 18.5 8 21M13 18.5l-1 2.5M17 18.5l-1 2.5" />
    </>
  ),
  weatherSnow: (
    <>
      <path d="M7.25 14.75a4 4 0 0 1-.5-7.97 5 5 0 0 1 9.75-1.9 4.25 4.25 0 0 1-.75 9.87Z" />
      <path d="M8.5 18.5v3M8.5 18.5 7 19.5M8.5 18.5 10 19.5M15.5 18.5v3M15.5 18.5 14 19.5M15.5 18.5 17 19.5" />
    </>
  ),
  weatherStorm: (
    <>
      <path d="M7.25 13.75a4 4 0 0 1-.5-7.97 5 5 0 0 1 9.75-1.9 4.25 4.25 0 0 1-.9 9.85Z" />
      <path d="m13 14-2.5 4h3l-2 4" />
    </>
  ),
  weatherFog: (
    <>
      <path d="M6 10.5a4 4 0 0 1 7.75-1.4A3.75 3.75 0 0 1 17 12.5" />
      <path d="M4.5 14.5h15M4.5 18h15" />
    </>
  ),
  home: (
    <>
      <path d="m4 11 8-6.5 8 6.5" />
      <path d="M6 9.5V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9.5" />
    </>
  ),
  map: (
    <>
      <path d="M9 4.5 4.5 6v13L9 17.5m0-13 6 2m-6-2v13m6-11 4.5-1.5v13L15 17.5m0-13v13m0-13-6-2" />
    </>
  ),
  arrowBack: <path d="M11 5.5 4.5 12l6.5 6.5M4.5 12h15" />,
  edit: (
    <>
      <path d="M4 20h4L18.5 9.5a2 2 0 0 0 0-2.83l-1.17-1.17a2 2 0 0 0-2.83 0L4 15v5Z" />
      <path d="M13.5 6.5 17.5 10.5" />
    </>
  ),
  helpingHand: (
    <>
      <path d="M4 14.5c0-1.4 1.1-2.5 2.5-2.5H11l3.5 1.75a1.25 1.25 0 0 1-1.1 2.25L10 15" />
      <path d="M4 14.5V20M10 15h4.25c.9 0 1.75-.5 2.25-1.25l2-3a1.25 1.25 0 0 0-1.9-1.6L14 11.5" />
      <path d="M12.5 4.5c1-1.2 2.8-1.2 3.5.2.7-1.4 2.5-1.4 3.5-.2 1 1.2.6 2.7-.5 3.8l-3 2.8-3-2.8c-1.1-1.1-1.5-2.6-.5-3.8Z" />
    </>
  ),
  speaker: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4Z" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
    </>
  ),
}

export function Icon({ name, size = 24, className, label }: IconProps) {
  const a11yProps = label
    ? { role: 'img' as const, 'aria-label': label }
    : { 'aria-hidden': true as const }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...a11yProps}
    >
      {paths[name]}
    </svg>
  )
}
