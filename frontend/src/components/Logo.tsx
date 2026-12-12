interface LogoProps {
  size?: 'md' | 'lg'
}

const sizes: Record<NonNullable<LogoProps['size']>, { icon: string; text: string }> = {
  md: { icon: 'h-7 w-7', text: 'text-xl' },
  lg: { icon: 'h-10 w-10', text: 'text-3xl' },
}

/** CropCare logo mark + wordmark. */
export default function Logo({ size = 'md' }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2 text-primary-700">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={sizes[size].icon} aria-hidden="true">
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
      </svg>
      <span className={`font-bold tracking-tight text-primary-800 ${sizes[size].text}`}>CropCare</span>
    </span>
  )
}
