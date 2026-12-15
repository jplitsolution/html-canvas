import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../../services/api/auth.api.js';
import { useStore } from '../../store/useStore.js';
import AdminLayout from '../../shared/components/AdminLayout.jsx';
import Button from '../../shared/components/Button.jsx';
import Input from '../../shared/components/Input.jsx';
import BrandLogo, { PartnerBadge } from '../../shared/components/BrandLogo.jsx';

export function LoginPage() {
  const navigate = useNavigate();
  const { setUser, addToast } = useStore();
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await authApi.login(email, password);
      setUser(data.user);
      addToast('Signed in successfully', 'success');
      navigate('/markets');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout minimal>
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm animate-slide-up">
          <div className="flex flex-col items-center text-center mb-8">
            <BrandLogo size="lg" showWordmark={false} className="mb-4" />
            <h1 className="text-2xl font-semibold text-fg">WAP Manager</h1>
            <p className="text-sm text-fg-muted mt-1">Campaign management platform</p>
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

              {error && <p className="text-sm text-danger text-center">{error}</p>}

              <Button variant="primary" className="w-full" type="submit" disabled={loading}>
                {loading ? 'Please wait...' : 'Sign in'}
              </Button>
            </form>
            <p className="text-xs text-fg-muted text-center mt-4">
              Local default: <code className="font-mono">admin@example.com</code> /{' '}
              <code className="font-mono">admin123</code>
            </p>
          </div>

          <p className="text-center text-xs text-fg-subtle mt-6">
            Manage subscription funnels by country and operator
          </p>
        </div>
      </div>
    </AdminLayout>
  );
}
