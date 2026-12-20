import { ArrowUpRight } from 'lucide-react'
import mayapadaLogo from '@/assets/sponsors/case collab/8-I-Mayapada 1.png'
import { ibccMayapadaCaseUrl } from '@/data/landing'

export default function IBCCCaseCard({ className = '' }: { className?: string }) {
  return (
    <section
      aria-labelledby="ibcc-case-heading"
      className={`@container rounded-3xl bg-white p-5 shadow-[0_12px_32px_rgb(0_40_120/0.18)] sm:p-6 ${className}`}
    >
      <div className="flex h-full flex-col @2xl:flex-row @2xl:items-center @2xl:gap-8">
        <img
          src={mayapadaLogo}
          alt="Mayapada Healthcare"
          width={1920}
          height={482}
          className="h-auto w-44 shrink-0"
        />
        <div className="mt-4 mb-4 flex-1 @2xl:my-0">
          <h3 id="ibcc-case-heading" className="font-heading text-base font-bold text-slate-900">
            Preliminary case brief
          </h3>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            This link is for registered teams; please share it only with your teammates.
          </p>
        </div>
        <a
          href={ibccMayapadaCaseUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#0A60F5] px-5 text-sm font-bold text-[#0A60F5] transition hover:bg-[#EEF4FF] focus-visible:ring-4 focus-visible:ring-[#0A60F5]/30 focus-visible:outline-none @2xl:mt-0 @2xl:w-auto"
        >
          Open Case Brief
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  )
}
