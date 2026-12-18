import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AppShell from '../../src/components/ui/AppShell'
import BrandLogo from '../../src/components/ui/BrandLogo'

vi.mock('../../src/context/AuthContext', () => ({
  useAuth: () => ({
    user: { name: 'Abhishek', role: 'admin' },
    loading: false,
    isAuthenticated: true,
    isAdmin: true,
  }),
}))

describe('Dark sidebar & studio chrome UI', () => {
  it('renders AppShell desktop sidebar with dark slate theme and navigation items', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppShell>
          <div>Main Studio View</div>
        </AppShell>
      </MemoryRouter>,
    )

    const sidebar = container.querySelector('aside')
    expect(sidebar).not.toBeNull()
    expect(sidebar.className).toContain('bg-[#0f172a]')
    expect(sidebar.className).toContain('text-slate-100')

    const dashLinks = screen.getAllByRole('link', { name: /Dashboard/i })
    expect(dashLinks.some((el) => el.className.includes('sidebar-nav-link-active'))).toBe(true)
    expect(screen.getAllByText('User Management').length).toBeGreaterThan(0)
    expect(screen.getByText('Main Studio View')).toBeInTheDocument()
    expect(screen.getByTestId('workspace-vector-bg')).toBeInTheDocument()
  })

  it('renders global SVG vector backdrop in minimal layout as well', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppShell minimal>
          <div>Login Surface</div>
        </AppShell>
      </MemoryRouter>,
    )
    const vectorBg = screen.getByTestId('workspace-vector-bg')
    expect(vectorBg).toBeInTheDocument()
    expect(vectorBg.querySelector('svg')).not.toBeNull()
  })

  it('switches BrandLogo wordmark to white on dark surfaces', () => {
    render(<BrandLogo dark showWordmark />)
    const wordmark = screen.getByText('WAP Manager')
    expect(wordmark.className).toContain('text-white')
  })
})
