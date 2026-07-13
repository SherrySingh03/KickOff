import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AnswerMeta } from '@/components/AnswerMeta'
import { getUiStrings } from '@/i18n/ui-strings'
import { venues } from '@/data/venues'

const venue = venues.find((v) => v.id === 'metlife')!
const strings = getUiStrings('en')

describe('AnswerMeta', () => {
  it('renders nothing when leaveBy is missing and the answer is not grounded', () => {
    const { container } = render(
      <AnswerMeta grounded={false} strings={strings} languageCode="en" />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('renders the leave-by chip in the venue timezone when leaveBy is present', () => {
    render(
      <AnswerMeta
        leaveBy={{ leaveByISO: '2026-07-10T17:00:00.000Z', arriveMinutesBefore: 60 }}
        venue={venue}
        grounded={false}
        strings={strings}
        languageCode="en"
      />
    )
    expect(screen.getByText(/Leave by/)).toBeInTheDocument()
  })

  it('omits the leave-by chip when leaveBy is undefined, even if venue is present', () => {
    render(<AnswerMeta venue={venue} grounded={false} strings={strings} languageCode="en" />)
    expect(screen.queryByText(/Leave by/)).not.toBeInTheDocument()
  })

  it('renders the source note only when grounded is true and a venue is present', () => {
    render(<AnswerMeta grounded={true} venue={venue} strings={strings} languageCode="en" />)
    expect(screen.getByText(new RegExp(venue.name))).toBeInTheDocument()
  })

  it('omits the source note when grounded is true but venue is missing', () => {
    render(<AnswerMeta grounded={true} strings={strings} languageCode="en" />)
    expect(screen.queryByText(/published guidance/)).not.toBeInTheDocument()
  })

  it('omits the source note when venue is present but grounded is false', () => {
    render(<AnswerMeta grounded={false} venue={venue} strings={strings} languageCode="en" />)
    expect(screen.queryByText(/published guidance/)).not.toBeInTheDocument()
  })

  it('falls back to the browser-local timezone when venue is missing (no crash, no timeZone option)', () => {
    render(
      <AnswerMeta
        leaveBy={{ leaveByISO: '2026-07-10T17:00:00.000Z', arriveMinutesBefore: 60 }}
        grounded={false}
        strings={strings}
        languageCode="en"
      />
    )
    expect(screen.getByText(/Leave by/)).toBeInTheDocument()
  })
})
