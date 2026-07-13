interface LogoProps {
  size?: number
  className?: string
  /**
   * Accessible label for standalone use (no adjacent "KickOff" text nearby).
   * Omit when the mark sits next to a visible wordmark/heading — that's the
   * common case in this app, so the mark stays decorative by default.
   */
  label?: string
}

export function Logo({ size = 40, className, label }: LogoProps) {
  const a11yProps = label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true as const }

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} {...a11yProps}>
      <rect width="100" height="100" rx="24" className="fill-pine" />
      <polygon points="50,20 71,76 50,61 29,76" className="fill-on-dark" />
      <circle cx="50" cy="66" r="6.5" className="fill-amber" />
    </svg>
  )
}
