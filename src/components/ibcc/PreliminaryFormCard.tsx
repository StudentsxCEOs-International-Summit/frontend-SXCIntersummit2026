import { ArrowUpRight } from 'lucide-react'
import { ibccPreliminaryFormUrl } from '@/data/landing'

/** Sends the team leader to the Google Form that collects the preliminary decks. */
export default function PreliminaryFormCard({ teamCode }: { teamCode: string }) {
  return (
    <div className="flex flex-col rounded-3xl bg-white p-5 shadow-[0_12px_32px_rgb(0_40_120/0.18)] sm:p-6">
      <h3 className="font-heading text-base font-bold text-slate-900">Preliminary slide deck</h3>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Submit your preliminary round deck through our Google Form. Your team code is{' '}
        <strong className="whitespace-nowrap text-slate-900">{teamCode}</strong>.
      </p>
      <p className="mt-1 mb-4 text-sm leading-6 text-slate-600">
        Submissions made through the form are not shown on this page yet.
      </p>
      <a
        href={ibccPreliminaryFormUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#0A60F5] to-[#0F7CFF] px-5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(10,96,245,0.25)] transition hover:opacity-95"
      >
        Submit via Google Form
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </a>
    </div>
  )
}
