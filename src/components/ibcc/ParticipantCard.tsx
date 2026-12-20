import { Building2, CalendarDays, Crown, GraduationCap, UserRound } from 'lucide-react'

interface ParticipantCardProps {
  name: string
  email: string
  institution: string | null
  major?: string | null
  yearOfStudy?: string | null
  role: 'Leader' | 'Member'
}

export default function ParticipantCard({
  name,
  email,
  institution,
  major,
  yearOfStudy,
  role,
}: ParticipantCardProps) {
  const isLeader = role === 'Leader'
  const details = [
    { icon: Building2, value: institution },
    { icon: GraduationCap, value: major },
    { icon: CalendarDays, value: yearOfStudy },
  ].filter((detail) => detail.value)

  return (
    <li className="flex gap-4 rounded-3xl bg-white p-5 shadow-[0_12px_32px_rgb(0_40_120/0.18)] sm:p-6">
      <span
        aria-hidden="true"
        className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
          isLeader ? 'bg-[#FFF3D1] text-[#B87400]' : 'bg-[#E7F0FF] text-[#1748be]'
        }`}
      >
        <UserRound className="h-6 w-6" />
        {isLeader && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#F5A90B] text-white ring-2 ring-white">
            <Crown className="h-3 w-3" />
          </span>
        )}
      </span>

      <div className="flex min-w-0 flex-1 flex-col items-start">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="font-heading text-base font-bold break-words text-slate-900">{name}</p>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isLeader ? 'bg-[#FFF3D1] text-[#8A5700]' : 'bg-[#E7F0FF] text-[#1748be]'
            }`}
          >
            {role}
          </span>
        </div>
        <p className="text-sm break-all text-slate-500">{email}</p>
        {details.length > 0 && (
          <ul className="mt-3 grid gap-1.5 text-sm text-slate-600">
            {details.map(({ icon: Icon, value }) => (
              <li key={value} className="flex items-start gap-1.5">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                {value}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}
