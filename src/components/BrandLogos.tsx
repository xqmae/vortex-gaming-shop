/**
 * Brand SVG logos for Steam, PlayStation, PlayStation Plus, Google, and payment
 * methods. Inline SVGs keep the dark theme cohesive and avoid external image
 * fetches. Sizes default to 1em via width/height = '100%'; container sets size.
 */

type Props = { className?: string };

export function SteamLogo({ className }: Props) {
  return (
    <svg viewBox="0 0 256 256" className={className} aria-hidden="true" role="img">
      <circle cx="128" cy="128" r="128" fill="#171a21" />
      <g fill="#c7d5e0">
        <path d="M150 78a32 32 0 0 1 31.5 37.4l34 13.9a8 8 0 0 1 4.7 6.8 8 8 0 0 1-4.6 7.2l-34.6 14.3A32 32 0 1 1 150 142a32 32 0 0 1 0-64Zm0 12a20 20 0 1 0 0 40 20 20 0 0 0 0-40Z" />
        <path d="M115 162.5 92 153a23 23 0 1 0 23 9.5Z" />
        <path d="M60 119.8c-13 3-23 14.7-23 28.7 0 16.3 13.2 29.5 29.5 29.5l24 10a12 12 0 0 0 16-11.3c0-9.7-2.8-18.7-7.6-26.3l-22-9.1a14 14 0 0 0-12 .2Z" opacity="0.85" />
      </g>
    </svg>
  );
}

export function PlayStationLogo({ className }: Props) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" role="img">
      <path
        fill="#0070d1"
        d="M9.5 2.1v15.9l3.8 1.3V7.3c0-.9.4-1.5 1-1.3.8.2 1.2 1.1 1.2 2.4v4.2c2.4 1.1 4.3.3 4.3-2.8 0-3.2-1.1-4.6-4.4-5.7-1.3-.4-3.6-1-5.9-1.6V2.1Zm-1.3 18.3c-2.5-.8-2.9-1.9-2.9-3.9 0-.9.2-1.7.5-2.5L8.2 15v2.6c0 .9.6 1.4 1.3 1.7L9.5 19.2l-1.3 1.2Z"
      />
    </svg>
  );
}

export function PlayStationPlusLogo({ className }: Props) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" role="img">
      <path fill="#0070d1" d="M9.5 2.1v15.9l3.8 1.3V7.3c0-.9.4-1.5 1-1.3.8.2 1.2 1.1 1.2 2.4v4.2c2.4 1.1 4.3.3 4.3-2.8 0-3.2-1.1-4.6-4.4-5.7-1.3-.4-3.6-1-5.9-1.6V2.1Z" />
      <path fill="#1f8fff" d="M4 16.5h3v2H4zM5.5 15h2v5h-2z" />
    </svg>
  );
}

export function GoogleLogo({ className }: Props) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" role="img">
      <path fill="#4285F4" d="M23.06 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h6.2a5.3 5.3 0 0 1-2.3 3.48v2.89h3.72c2.18-2 3.44-4.96 3.44-8.38Z" />
      <path fill="#34A853" d="M12 24c3.1 0 5.7-1.03 7.6-2.78l-3.72-2.89c-1.03.69-2.35 1.1-3.88 1.1-2.98 0-5.5-2.01-6.4-4.72H1.78v2.97A11.99 11.99 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.6 14.71a7.2 7.2 0 0 1 0-4.6V7.14H1.78a12 12 0 0 0 0 10.54l3.82-2.97Z" />
      <path fill="#EA4335" d="M12 4.77c1.68 0 3.2.58 4.39 1.72l3.29-3.29C17.7 1.2 15.1 0 12 0 7.31 0 3.25 2.69 1.78 6.6l3.82 2.97C6.5 6.78 9.02 4.77 12 4.77Z" />
    </svg>
  );
}

export function InstaPayLogo({ className }: Props) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" role="img">
      <rect width="48" height="48" rx="10" fill="#c5292a" />
      <path fill="#fff" d="M12 18.5h6.2c2.5 0 4 1.1 4 3.2 0 1.4-.8 2.3-1.9 2.6 1.4.3 2.4 1.3 2.4 3 0 2.3-1.6 3.5-4.3 3.5H12V18.5Zm3 5.1h2.6c1 0 1.6-.5 1.6-1.3 0-.8-.6-1.2-1.6-1.2H15v2.5Zm0 5.2h2.9c1.1 0 1.7-.5 1.7-1.4 0-.9-.6-1.4-1.7-1.4H15v2.8Z" />
      <path fill="#fff" d="M25 18.5h3.4l3 6 3-6H38v12.3h-2.9v-7.2l-2.7 5.4h-1.9l-2.7-5.4v7.2H25V18.5Z" />
    </svg>
  );
}

export function VodafoneLogo({ className }: Props) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" role="img">
      <circle cx="24" cy="24" r="24" fill="#e60000" />
      <path fill="#fff" d="M24 9c-7.2 0-13 5.8-13 13 0 6.6 4.9 12 11.3 12.9-.4-1.4-.6-2.9-.4-4.2.2-1.5 1.4-4.4 3.2-7.3 1.2-1.9 2.4-3.5 3.4-4.7 0 0-.1 1.6-.1 2.6 0 2.6 1.3 4.1 3.2 4.1 2.2 0 3.7-1.6 3.7-4.2 0-1.2-.4-2.4-1-3.3A12.9 12.9 0 0 0 24 9Z" />
    </svg>
  );
}

export function PayPalLogo({ className }: Props) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" role="img">
      <path fill="#003087" d="M16 13h7.5c4 0 6.8 2.2 6.8 6 0 4.5-3.5 7-8.5 7h-3l-1 6h-4l2.2-19Z" />
      <path fill="#009cde" d="M22 16.5h3.6c2.2 0 3.7 1.1 3.7 3.1 0 2.7-2.1 4.4-5.2 4.4h-2.6l-.7 6h-3l1.2-13.5Z" />
    </svg>
  );
}

export function WhatsAppLogo({ className }: Props) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" role="img">
      <path fill="#25D366" d="M.06 24l1.68-6.1A11.93 11.93 0 0 1 .14 11.9C.14 5.34 5.48 0 12.04 0a11.82 11.82 0 0 1 8.4 3.48 11.78 11.78 0 0 1 3.48 8.4c0 6.56-5.34 11.9-11.9 11.9a11.9 11.9 0 0 1-5.68-1.45L.06 24Zm6.6-3.8c1.68.98 3.28 1.56 5.34 1.56 5.45 0 9.88-4.43 9.88-9.88 0-5.45-4.43-9.88-9.88-9.88-5.45 0-9.88 4.43-9.88 9.88 0 2.06.5 3.66 1.56 5.34l-.98 3.58 3.96-1.6Z" />
      <path fill="#fff" d="M17.5 14.4c-.07-.12-.27-.2-.56-.34-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51l-.57-.01c-.2 0-.52.07-.8.37s-1.05 1.02-1.05 2.5 1.07 2.9 1.22 3.1c.15.2 2.1 3.2 5.1 4.48.7.3 1.26.48 1.7.62.71.22 1.36.2 1.87.12.57-.08 1.76-.72 2-1.4.25-.7.25-1.28.17-1.4Z" />
    </svg>
  );
}
