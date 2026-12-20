import { Check, CircleAlert } from 'lucide-react'

export interface ProgressStep {
  label: string
  hint: string
  /** `waiting` is submitted but not confirmed yet; `problem` needs the team to act again. */
  state: 'done' | 'waiting' | 'todo' | 'locked' | 'problem'
}

const CIRCLE: Record<ProgressStep['state'], string> = {
  done: 'border-emerald-500 bg-emerald-500 text-white',
  waiting: 'border-[#F5A90B] bg-[#FFF3D1] text-[#8A5700]',
  todo: 'border-[#0A60F5] bg-white text-[#0A60F5] ring-4 ring-[#0A60F5]/15',
  locked: 'border-slate-200 bg-slate-100 text-slate-500',
  problem: 'border-red-500 bg-red-50 text-red-600',
}

const HINT: Record<ProgressStep['state'], string> = {
  done: 'text-emerald-700',
  waiting: 'text-[#8A5700]',
  todo: 'text-[#0A60F5]',
  locked: 'text-slate-500',
  problem: 'text-red-600',
}

/** The team's path through IBCC, kept short: one row on desktop, a tight list on smaller screens. */
export default function TeamProgress({ steps }: { steps: ProgressStep[] }) {
  return (
    <section
      aria-labelledby="progress-heading"
      className="mt-5 rounded-3xl bg-white px-5 py-4 shadow-[0_12px_32px_rgb(0_40_120/0.18)]"
    >
      <h2 id="progress-heading" className="sr-only">
        Progress
      </h2>
      <ol className="flex flex-col gap-3 lg:flex-row lg:gap-4">
        {steps.map((step, index) => (
          <li
            key={step.label}
            className="relative flex items-center gap-3 lg:flex-auto lg:last:flex-none"
          >
            {index < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute top-1/2 left-[15px] h-[calc(100%+12px)] w-0.5 lg:hidden ${
                  step.state === 'done' ? 'bg-emerald-500' : 'bg-slate-200'
                }`}
              />
            )}
            <span
              aria-hidden="true"
              className={`font-heading relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${CIRCLE[step.state]}`}
            >
              {step.state === 'done' ? (
                <Check className="h-4 w-4" strokeWidth={3} />
              ) : step.state === 'problem' ? (
                <CircleAlert className="h-4 w-4" />
              ) : (
                index + 1
              )}
            </span>
            <div className="min-w-0">
              <p className="text-sm leading-5 font-bold text-slate-900">{step.label}</p>
              <p className={`text-xs leading-4 font-medium ${HINT[step.state]}`}>{step.hint}</p>
            </div>
            {index < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`hidden h-0.5 min-w-4 flex-1 lg:block ${
                  step.state === 'done' ? 'bg-emerald-500' : 'bg-slate-200'
                }`}
              />
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
