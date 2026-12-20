import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MyTeamPage from '@/pages/user/MyTeamPage'
import { ibccService, type MyTeam } from '@/services/ibcc'

const reply = (status: number, message: string, data?: unknown) =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status })

const team = (overrides: Partial<MyTeam> = {}): MyTeam => ({
  id: 5,
  name: 'Team Alpha',
  code: 'A-001',
  status: 'REGISTERED',
  isLeader: true,
  competitionStage: 'REGISTRATION',
  payment: { status: 'NOT_SUBMITTED', isUploaded: false, submittedAt: null },
  selectionResult: { isAnnounced: false, isQualified: false, announcementMessage: null },
  leader: { id: 1, name: 'Lead', email: 'lead@example.com', institution: 'UI' },
  members: [],
  submissions: {
    requirementsCompleted: true,
    paymentSubmitted: false,
    paymentSubmittedAt: null,
    preliminaryOutputSubmitted: false,
    preliminarySubmittedAt: null,
  },
  ...overrides,
})

const renderWith = (myTeam: MyTeam) => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => reply(200, 'ok', myTeam)),
  )
  return render(
    <MemoryRouter>
      <MyTeamPage />
    </MemoryRouter>,
  )
}

afterEach(() => vi.unstubAllGlobals())

describe('My Team submissions', () => {
  it('offers only the preliminary deck during the free preliminary round', async () => {
    renderWith(team())

    expect(
      await screen.findByRole('heading', { name: 'Preliminary slide deck' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Semifinal payment' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Semifinal slide deck' })).not.toBeInTheDocument()
    // Payment is not mentioned at all before the team reaches the semifinal.
    expect(screen.queryByText(/payment|Rp 180/i)).not.toBeInTheDocument()
  })

  it('sends the leader to the Google Form for the preliminary deck', async () => {
    const { container } = renderWith(team())

    expect(await screen.findByRole('link', { name: 'Submit via Google Form' })).toHaveAttribute(
      'href',
      'https://bit.ly/PreliminaryPhaseSubmissionIBCC_SxC2026',
    )
    expect(container.querySelector('input[type=file]')).toBeNull()
  })

  it('keeps the uploaded file name visible after the team status refreshes', async () => {
    let teamRequestCount = 0
    const myTeam = team({ semifinal: { eligible: true, submitted: false, submittedAt: null } })
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const path = String(url).replace(/^https?:\/\/[^/]+\/api/, '')
        if (path === '/ibcc/submission/semifinal') return reply(201, 'ok', {})
        if (path === '/ibcc/my-team') {
          teamRequestCount += 1
          return reply(
            200,
            'ok',
            teamRequestCount === 1
              ? myTeam
              : {
                  ...myTeam,
                  semifinal: { eligible: true, submitted: true, submittedAt: null },
                },
          )
        }
        return reply(404, 'Not found')
      }),
    )
    const { container } = render(
      <MemoryRouter>
        <MyTeamPage />
      </MemoryRouter>,
    )

    await screen.findByRole('heading', { name: 'Semifinal slide deck' })
    fireEvent.change(container.querySelector('input[accept*=".pdf"]') as HTMLInputElement, {
      target: { files: [new File(['deck'], 'team-final.pdf', { type: 'application/pdf' })] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send semifinal deck' }))

    expect(await screen.findByText('team-final.pdf')).toBeInTheDocument()
  })

  it('asks the team to join the preliminary WhatsApp group', async () => {
    renderWith(team())

    const join = await screen.findByRole('link', { name: 'Join WhatsApp Group 2' })
    expect(join).toHaveAttribute('href', 'https://chat.whatsapp.com/JpqEkX2llR12p2IdMlYudq')
    expect(screen.getByText(/whole team has joined the WhatsApp group/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Open Case Brief/i })).toHaveAttribute(
      'href',
      'https://bit.ly/Case1IBCCxMayapadaHealthcare_Sxc2026',
    )
  })

  it('does not show the case brief when the account has no registered team', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => reply(404, 'No registered team found for this user.')),
    )
    render(
      <MemoryRouter>
        <MyTeamPage />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'No Team Yet' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Open Case Brief/i })).not.toBeInTheDocument()
  })

  it('opens the Rp 180.000 payment and the semifinal deck once the team passed the preliminary', async () => {
    renderWith(
      team({
        preliminaryResult: 'PASSED',
        semifinal: { eligible: true, submitted: false, submittedAt: null },
        submissions: {
          requirementsCompleted: true,
          paymentSubmitted: false,
          paymentSubmittedAt: null,
          preliminaryOutputSubmitted: true,
          preliminarySubmittedAt: null,
        },
      }),
    )

    expect(await screen.findByRole('heading', { name: 'Semifinal payment' })).toBeInTheDocument()
    expect(screen.getAllByText(/Rp 180.000/).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: 'Semifinal slide deck' })).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Preliminary slide deck' }),
    ).not.toBeInTheDocument()
  })

  it('opens the semifinal upload for a qualified team and hides finished ones', async () => {
    renderWith(
      team({
        selectionResult: { isAnnounced: true, isQualified: true, announcementMessage: 'Congrats' },
        payment: { status: 'PAID', isUploaded: true, submittedAt: null },
        submissions: {
          requirementsCompleted: true,
          paymentSubmitted: true,
          paymentSubmittedAt: null,
          preliminaryOutputSubmitted: true,
          preliminarySubmittedAt: null,
        },
      }),
    )

    expect(await screen.findByRole('heading', { name: 'Semifinal slide deck' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Semifinal payment' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Preliminary slide deck' }),
    ).not.toBeInTheDocument()
  })

  it('shows a processing notice while files are still being copied to Drive', async () => {
    renderWith(
      team({
        submissions: {
          requirementsCompleted: true,
          paymentSubmitted: false,
          paymentSubmittedAt: null,
          preliminaryOutputSubmitted: false,
          preliminarySubmittedAt: null,
          filesProcessing: true,
          pendingFileCount: 5,
        },
      }),
    )

    expect(await screen.findByText(/received and are being processed/)).toBeInTheDocument()
    expect(screen.getByText('Registration files (processing)')).toBeInTheDocument()
  })

  it('does not let the leader edit the registered details', async () => {
    renderWith(team())

    await screen.findByRole('heading', { name: 'Participants' })
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument()
  })

  it('tells members that only the leader can upload', async () => {
    renderWith(team({ isLeader: false }))

    expect(await screen.findByText(/Only the team leader can upload/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Semifinal payment' })).not.toBeInTheDocument()
  })

  it('rejects a payment proof that is not an image before sending anything', async () => {
    const { container } = renderWith(
      team({ semifinal: { eligible: true, submitted: false, submittedAt: null } }),
    )
    await screen.findByRole('heading', { name: 'Semifinal payment' })

    const input = container.querySelector('input[type=file]') as HTMLInputElement
    fireEvent.change(input, {
      target: { files: [new File(['x'], 'proof.pdf', { type: 'application/pdf' })] },
    })

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/Only JPG, JPEG, PNG/))
  })
})

describe('upload requests', () => {
  it('send the file under the field name `file` (what multer expects) plus teamId', async () => {
    const fetchMock = vi.fn(async () => reply(201, 'ok', {}))
    vi.stubGlobal('fetch', fetchMock)

    const file = new File(['x'], 'proof.png', { type: 'image/png' })
    await ibccService.submitPayment(file, 5)
    await ibccService.submitPreliminary(file, 5)
    await ibccService.submitSemifinal(file, 5)

    const calls = fetchMock.mock.calls as unknown as [string, RequestInit][]
    expect(calls.map(([url]) => url.replace(/^https?:\/\/[^/]+\/api/, ''))).toEqual([
      '/ibcc/submission/payment',
      '/ibcc/submission/preliminary',
      '/ibcc/submission/semifinal',
    ])
    for (const [, init] of calls) {
      const body = init.body as FormData
      expect(body.get('file')).toBeInstanceOf(File)
      expect(body.get('teamId')).toBe('5')
      expect(init.credentials).toBe('include')
    }
  })
})
