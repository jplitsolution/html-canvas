import { memo, useState } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { login } from '../services/api/auth'
import { useAuth } from '../context/AuthContext'
import AppShell from '../components/ui/AppShell'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import BrandLogo, { PartnerBadge } from '../components/ui/BrandLogo'
import { brand } from '../theme/brand'

function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, loading: authLoading } = useAuth()
  const redirectTo = location.state?.from?.pathname || '/markets'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login({ email, password })
      navigate(redirectTo)
      window.location.reload()
    } catch (err) {
      setError(err.message || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) {
    return (
      <AppShell minimal>
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <p className="text-fg-muted">Loading...</p>
        </div>
      </AppShell>
    )
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  return (
    <AppShell minimal>
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm animate-slide-up">
          <div className="flex flex-col items-center text-center mb-8">
            <BrandLogo size="lg" showWordmark={false} className="mb-4" />
            <h1 className="text-2xl font-semibold text-fg">{brand.name || 'WAP Manager'}</h1>
            <p className="text-sm text-fg-muted mt-1">
              {brand.tagline || 'Campaign management platform'}
            </p>
            <PartnerBadge className="mt-4" />
          </div>

          <div className="surface-card p-6">
            <h2 className="text-sm font-semibold text-fg mb-4">Sign in</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-fg mb-1.5">Email</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-fg mb-1.5">Password</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  required
                />
              </div>

              {error && (
                <p className="text-sm text-danger text-center">{error}</p>
              )}

              <Button variant="primary" className="w-full" type="submit" disabled={loading}>
                {loading ? 'Please wait...' : 'Sign in'}
              </Button>
            </form>
            <p className="text-xs text-fg-muted text-center mt-4">
              Need an account? Ask your admin to create one.
            </p>
          </div>

          <p className="text-center text-xs text-fg-subtle mt-6">
            {brand.footerNote || 'Manage subscription funnels by country and operator'}
          </p>
        </div>
      </div>
    </AppShell>
  )
}

export default memo(LoginPage)
