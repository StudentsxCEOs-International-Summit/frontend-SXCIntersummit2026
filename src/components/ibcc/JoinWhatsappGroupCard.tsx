import WhatsAppLogo from '@/components/WhatsAppLogo'
import { ibccWhatsappGroupUrl } from '@/data/landing'

/**
 * Asks the team to make sure every member has joined the IBCC Preliminary WhatsApp group, where the case,
 * announcements and Q&A are shared. Shown after team registration and on My Team.
 */
export function JoinWhatsappGroupCard({
  link,
  className = '',
}: {
  link?: string | null
  className?: string
}) {
  const href = link || ibccWhatsappGroupUrl

  return (
    <div
      className={`@container rounded-3xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-left ${className}`}
    >
      <div className="@md:flex @md:items-center @md:gap-4">
        <span
          aria-hidden="true"
          className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white @md:flex"
        >
          <WhatsAppLogo className="h-6 w-6" />
        </span>
        <div className="flex-1">
          <p className="font-heading text-sm font-extrabold sm:text-base text-emerald-800">
            Make sure your whole team has joined the WhatsApp group
          </p>
          <p className="text-sm leading-5 text-emerald-900/80">
            IBCC 2026 announcements are shared there. Please send the link to your teammates too.{' '}
            <strong>Already in Group 1? You don&apos;t need to join again.</strong>
          </p>
        </div>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-5 text-sm font-bold text-white shadow-[0_6px_16px_rgba(37,211,102,0.35)] hover:bg-[#1EBE5A] @md:mt-0 @md:w-auto"
        >
          <WhatsAppLogo className="h-5 w-5" />
          Join WhatsApp Group 2
        </a>
      </div>
    </div>
  )
}

export default JoinWhatsappGroupCard
