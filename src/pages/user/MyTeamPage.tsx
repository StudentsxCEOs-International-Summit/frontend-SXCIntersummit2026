import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check, Clock } from 'lucide-react'
import { ContactTeamText } from '@/components/ContactTeamText'
import { usePageTitle } from '@/hooks/usePageTitle'
import { ApiError } from '@/lib/api'
import { ibccService, type MyTeam, type TeamMemberInfo } from '@/services/ibcc'
import Footer from '@/components/landing/Footer'
import UploadCard from '@/components/ibcc/UploadCard'
import IBCCCaseCard from '@/components/ibcc/IBCCCaseCard'
import ParticipantCard from '@/components/ibcc/ParticipantCard'
import TeamProgress, { type ProgressStep } from '@/components/ibcc/TeamProgress'
import PreliminaryFormCard from '@/components/ibcc/PreliminaryFormCard'
import JoinWhatsappGroupCard from '@/components/ibcc/JoinWhatsappGroupCard'
import { SEMIFINAL_FEE_TEXT, statusLabel } from '@/data/fees'

type Load =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; team: MyTeam }

/**
 * Payment and the semifinal deck only open for teams that passed the preliminary. An older
 * backend does not send `semifinal`, so fall back to the qualified flag it always had.
 */
const semifinalOpen = (team: MyTeam) => team.semifinal?.eligible ?? team.selectionResult.isQualified

const STAGE_LABEL: Record<MyTeam['competitionStage'], string> = {
  REGISTRATION: 'Registration',
  PREELIM: 'Preliminary',
  SEMIFINAL: 'Semifinal',
}

/** Payment and the semifinal deck stay out of the list until the team has passed the preliminary. */
function progressSteps(team: MyTeam, filesProcessing: boolean): ProgressStep[] {
  const { submissions, payment, semifinal } = team
  const steps: ProgressStep[] = [
    filesProcessing
      ? {
          label: 'Registration files (processing)',
          hint: 'We are saving your files',
          state: 'waiting',
        }
      : submissions.requirementsCompleted
        ? { label: 'Registration requirements', hint: 'Completed', state: 'done' }
        : { label: 'Registration requirements', hint: 'Not completed', state: 'todo' },
    submissions.preliminaryOutputSubmitted
      ? {
          label: 'Preliminary slide deck',
          hint: submissions.preliminarySubmittedAt
            ? `Submitted ${new Date(submissions.preliminarySubmittedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`
            : 'Submitted',
          state: 'done',
        }
      : { label: 'Preliminary slide deck', hint: 'Submit via Google Form', state: 'todo' },
  ]

  if (!semifinalOpen(team)) {
    if (team.preliminaryResult !== 'FAILED') {
      steps.push({ label: 'Semifinal', hint: 'Opens if your team passes', state: 'locked' })
    }
    return steps
  }

  const paymentStep: Record<MyTeam['payment']['status'], Omit<ProgressStep, 'label'>> = {
    PAID: { hint: 'Verified', state: 'done' },
    PENDING_VERIFICATION: { hint: 'Awaiting verification', state: 'waiting' },
    REJECTED: { hint: 'Rejected, please upload again', state: 'problem' },
    NOT_SUBMITTED: { hint: SEMIFINAL_FEE_TEXT, state: 'todo' },
  }
  steps.push(
    { label: 'Semifinal payment', ...paymentStep[payment.status] },
    semifinal?.submitted
      ? { label: 'Semifinal slide deck', hint: 'Submitted', state: 'done' }
      : { label: 'Semifinal slide deck', hint: 'Upload below', state: 'todo' },
  )
  return steps
}

const PROCESSING_POLL_MS = 6000
const DECK_EXTENSIONS = ['pdf', 'ppt', 'pptx']
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif']

function InfoCard({
  title,
  children,
  fileName,
  pending = false,
}: {
  title: string
  children: string
  fileName?: string
  /** Received but still waiting for the committee, so it gets a clock instead of a check. */
  pending?: boolean
}) {
  const Icon = pending ? Clock : Check
  return (
    <div className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-[0_12px_32px_rgb(0_40_120/0.18)] sm:p-6">
      <span
        aria-hidden="true"
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
          pending ? 'bg-[#FFF3D1] text-[#8A5700]' : 'bg-emerald-500 text-white'
        }`}
      >
        <Icon className="h-6 w-6" strokeWidth={pending ? 2 : 3} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-heading text-base font-bold text-slate-900">{title}</h3>
        <p
          className={`mt-0.5 text-sm font-medium ${pending ? 'text-[#8A5700]' : 'text-emerald-700'}`}
        >
          {children}
        </p>
        {fileName && (
          <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium break-all text-slate-700">
            {fileName}
          </p>
        )}
      </div>
    </div>
  )
}

/**
 * The upload endpoints (POST /ibcc/submission/*) only check that the caller leads a team, so the
 * page decides which uploads make sense from the data GET /ibcc/my-team returns.
 */
type SubmissionType = 'payment' | 'semifinal'
type RecentUploads = Partial<Record<SubmissionType, string>>

function SubmissionCards({
  team,
  recentUploads,
  onUploaded,
}: {
  team: MyTeam
  recentUploads: RecentUploads
  onUploaded: (type: SubmissionType, fileName: string) => void
}) {
  const cards: ReactNode[] = []

  const eligible = semifinalOpen(team)

  // The preliminary round is free, so there is no payment card before the semifinal.
  const paymentStatus = team.payment.status
  if (eligible && (paymentStatus === 'NOT_SUBMITTED' || paymentStatus === 'REJECTED')) {
    cards.push(
      <UploadCard
        key="payment"
        title="Semifinal payment"
        badge={SEMIFINAL_FEE_TEXT}
        description={
          paymentStatus === 'REJECTED'
            ? `Your last payment proof was rejected. Please transfer ${SEMIFINAL_FEE_TEXT} and upload a new, clear proof of payment.`
            : `The semifinal fee is ${SEMIFINAL_FEE_TEXT}. Transfer it, then upload a screenshot or photo of the proof.`
        }
        extensions={IMAGE_EXTENSIONS}
        maxMB={5}
        buttonLabel="Send payment proof"
        onUpload={async (file) => {
          await ibccService.submitPayment(file, team.id)
          onUploaded('payment', file.name)
        }}
      />,
    )
  } else if (eligible && paymentStatus === 'PENDING_VERIFICATION') {
    cards.push(
      <InfoCard key="payment" title="Semifinal payment" pending fileName={recentUploads.payment}>
        {team.payment.isProcessing
          ? 'Received. Your proof is being processed, then the committee will verify it.'
          : 'Received. The committee is verifying your payment.'}
      </InfoCard>,
    )
  }

  if (!team.submissions.preliminaryOutputSubmitted) {
    cards.push(<PreliminaryFormCard key="preliminary" teamCode={team.code} />)
  } else if (!eligible) {
    cards.push(
      <InfoCard key="preliminary" title="Preliminary slide deck">
        Uploaded successfully.
      </InfoCard>,
    )
  }

  if (eligible && !team.semifinal?.submitted) {
    cards.push(
      <UploadCard
        key="semifinal"
        title="Semifinal slide deck"
        description="Your team advanced to the semifinal. Upload your semifinal deck as a PDF or PowerPoint file."
        extensions={DECK_EXTENSIONS}
        maxMB={20}
        buttonLabel="Send semifinal deck"
        onUpload={async (file) => {
          await ibccService.submitSemifinal(file, team.id)
          onUploaded('semifinal', file.name)
        }}
      />,
    )
  } else if (eligible && team.semifinal?.submitted) {
    cards.push(
      <InfoCard key="semifinal" title="Semifinal slide deck" fileName={recentUploads.semifinal}>
        Uploaded successfully.
      </InfoCard>,
    )
  }

  if (cards.length === 0) {
    return (
      <p className="rounded-2xl bg-white/95 px-5 py-4 text-sm text-slate-600">
        Nothing to upload right now.
      </p>
    )
  }

  return <>{cards}</>
}

export default function MyTeamPage() {
  usePageTitle('My Team')
  const [state, setState] = useState<Load>({ kind: 'loading' })
  const [recentUploads, setRecentUploads] = useState<RecentUploads>({})
  const handleUploaded = (type: SubmissionType, fileName: string) => {
    setRecentUploads((current) => ({ ...current, [type]: fileName }))
    reload()
  }
  // Bumped after an upload so the page re-reads GET /ibcc/my-team without flashing a spinner.
  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((key) => key + 1)

  const filesProcessing = state.kind === 'ready' && Boolean(state.team.submissions.filesProcessing)

  // While files are still being copied to Drive, quietly re-read the team until they finish.
  useEffect(() => {
    if (!filesProcessing) return
    const timer = window.setTimeout(reload, PROCESSING_POLL_MS)
    return () => window.clearTimeout(timer)
  }, [filesProcessing, reloadKey])

  useEffect(() => {
    let cancelled = false
    ibccService
      .getMyTeam()
      .then((team) => {
        if (!cancelled) setState({ kind: 'ready', team })
      })
      .catch((err) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) setState({ kind: 'empty' })
        else
          setState({
            kind: 'error',
            message: err instanceof ApiError ? err.message : 'Could not load your team.',
          })
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  return (
    <div className="bg-landing relative overflow-hidden">
      <section className="mx-auto w-full max-w-[1100px] px-4 pt-32 pb-20 sm:px-6 sm:pt-40">
        {state.kind === 'loading' && (
          <div className="flex justify-center py-24" role="status">
            <span className="h-10 w-10 animate-spin rounded-full border-4 border-white/30 border-t-white" />
            <span className="sr-only">Loading…</span>
          </div>
        )}

        {state.kind === 'error' && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-white p-6 text-center text-red-600"
          >
            <ContactTeamText text={state.message} />
          </div>
        )}

        {state.kind === 'empty' && (
          <div className="rounded-3xl bg-white p-8 text-center shadow-[0_0_24px_rgba(255,255,255,0.35)]">
            <h1 className="font-heading text-2xl font-extrabold text-[#0b4fd1]">No Team Yet</h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              You haven&apos;t registered a team for IBCC 2026. Gather your teammates and sign up!
            </p>
            <Link
              to="/team-register"
              className="bg-gold-gloss text-outline-sm font-heading mt-6 inline-flex rounded-full border-2 border-white/90 px-8 py-2.5 text-sm font-bold shadow-[0_4px_16px_rgb(245_158_11/0.45)]"
            >
              Register Your Team
            </Link>
          </div>
        )}

        {state.kind === 'ready' && (
          <>
            <header>
              <p className="font-heading text-sm font-semibold text-white">
                IBCC 2026 · {STAGE_LABEL[state.team.competitionStage]}
              </p>
              <h1
                className="font-heading mt-1 text-4xl font-extrabold break-words text-white italic md:text-5xl"
                style={{ textShadow: '0 3px 0 #003F9E, 0 0 22px rgba(2, 98, 244, 0.7)' }}
              >
                {state.team.name}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white px-4 py-1 text-sm font-bold text-[#0b4fd1]">
                  Team code: {state.team.code}
                </span>
                <span className="rounded-full bg-[#FFF3D1] px-4 py-1 text-sm font-semibold text-[#8A5700]">
                  {statusLabel(state.team.status)}
                </span>
              </div>
            </header>

            <TeamProgress steps={progressSteps(state.team, filesProcessing)} />

            {/* Right above the submissions: teams missed the group link when it sat further down. */}
            {state.team.competitionStage !== 'SEMIFINAL' &&
              state.team.preliminaryResult !== 'FAILED' && (
                <JoinWhatsappGroupCard link={state.team.waGroupLink} className="mt-4" />
              )}

            {filesProcessing && (
              <p
                role="status"
                className="mt-6 flex items-center justify-center gap-3 rounded-2xl bg-white px-5 py-4 text-center text-sm font-medium text-[#0b4fd1]"
              >
                <span
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[#0b4fd1]/30 border-t-[#0b4fd1]"
                />
                Your files were received and are being processed. This page updates by itself, and
                your submission time is already recorded.
              </p>
            )}

            {state.team.preliminaryResult === 'PASSED' && (
              <div className="mt-6 flex items-center gap-4 rounded-3xl bg-emerald-50 p-5 sm:px-7">
                <span aria-hidden="true" className="text-4xl sm:text-5xl">
                  🎉
                </span>
                <div>
                  <p className="font-heading text-lg font-extrabold text-emerald-800">
                    Congratulations, your team passed the preliminary round!
                  </p>
                  <p className="mt-0.5 text-sm leading-6 text-emerald-900/80">
                    Next, pay the semifinal fee of {SEMIFINAL_FEE_TEXT} and upload your semifinal
                    deck below.
                  </p>
                </div>
              </div>
            )}
            {state.team.preliminaryResult === 'FAILED' && (
              <p className="mt-6 rounded-2xl bg-white px-5 py-4 text-center text-sm font-medium text-slate-700">
                Thank you for taking part in the preliminary round. Sadly, your team did not advance
                to the semifinal this time.
              </p>
            )}

            {state.team.selectionResult.isAnnounced &&
              state.team.selectionResult.announcementMessage && (
                <p
                  className={`mt-6 rounded-2xl px-5 py-4 text-center text-sm font-medium ${
                    state.team.selectionResult.isQualified
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-white text-slate-700'
                  }`}
                >
                  {state.team.selectionResult.announcementMessage}
                </p>
              )}

            {/* With an odd number of cards the case brief takes the full first row, so the grid never leaves a hole. */}
            <section className="mt-8" aria-labelledby="submissions-heading">
              <h2
                id="submissions-heading"
                className="font-heading mb-3 text-lg font-extrabold text-white"
              >
                Case &amp; Submissions
              </h2>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:[&>*:first-child:nth-last-child(odd)]:col-span-2">
                <IBCCCaseCard />
                {!state.team.isLeader ? (
                  <p className="flex items-center rounded-3xl bg-white p-5 shadow-[0_12px_32px_rgb(0_40_120/0.18)] sm:p-6 text-sm text-slate-600">
                    Only the team leader can upload files for the team.
                  </p>
                ) : (
                  // Payment is not mentioned before the semifinal: teams only hear about it once they pass.
                  <SubmissionCards
                    team={state.team}
                    recentUploads={recentUploads}
                    onUploaded={handleUploaded}
                  />
                )}
              </div>
            </section>

            <section className="mt-8" aria-labelledby="participants-heading">
              <h2
                id="participants-heading"
                className="font-heading mb-3 text-lg font-extrabold text-white"
              >
                Participants
              </h2>
              <ul className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                <ParticipantCard
                  name={state.team.leader.name}
                  email={state.team.leader.email}
                  institution={state.team.leader.institution}
                  major={state.team.leader.major}
                  yearOfStudy={state.team.leader.yearOfStudy}
                  role="Leader"
                />
                {state.team.members.map((m: TeamMemberInfo) => (
                  <ParticipantCard
                    key={m.id}
                    name={m.name}
                    email={m.email}
                    institution={m.institution}
                    major={m.major}
                    yearOfStudy={m.yearOfStudy}
                    role="Member"
                  />
                ))}
              </ul>
            </section>
          </>
        )}
      </section>
      <Footer />
    </div>
  )
}
