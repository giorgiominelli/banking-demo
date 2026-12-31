import { render, screen } from '@testing-library/react'
import EmptyState from './components/EmptyState'

describe('EmptyState', () => {
  it('shows a short title and one line of help', () => {
    const { container } = render(<EmptyState title="No open exceptions." hint="Every movement has a certain match." />)
    expect(screen.getByText('No open exceptions.')).toHaveClass('empty-title')
    expect(screen.getByText('Every movement has a certain match.')).toHaveClass('muted')
    expect(container.querySelector('.empty')).not.toBeNull()
  })
})
