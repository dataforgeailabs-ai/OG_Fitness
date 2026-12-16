import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Dumbbell, Lock, Phone, ShieldCheck } from 'lucide-react';
import { authService } from '../../services/authService';

export const LoginPage: React.FC<{ onAuthenticated: () => void }> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'MEMBER' | 'ADMIN'>('MEMBER');
  const [mobile, setMobile] = useState('');
  const [secret, setSecret] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      if (mode === 'MEMBER') {
        await authService.memberLogin(mobile, secret);
        onAuthenticated();
        navigate('/member');
      } else {
        await authService.adminLogin(mobile, secret);
        onAuthenticated();
        navigate('/admin');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-og-black text-white flex flex-col justify-center px-4">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-og-neon/10 border border-og-neon/40 flex items-center justify-center mx-auto">
            <Dumbbell className="w-9 h-9 text-og-neon" />
          </div>
          <h1 className="text-2xl font-black tracking-wider">OG FITNESS LAB</h1>
          <p className="text-xs text-og-muted">Member & Administrator Portal</p>
        </div>

        <div className="grid grid-cols-2 bg-og-charcoal p-1 rounded-xl border border-og-border">
          <button
            type="button"
            onClick={() => { setMode('MEMBER'); setSecret(''); setError(''); }}
            className={`py-2.5 text-xs font-bold rounded-lg transition ${
              mode === 'MEMBER' ? 'bg-og-neon text-black' : 'text-og-muted hover:text-white'
            }`}
          >
            MEMBER LOGIN
          </button>
          <button
            type="button"
            onClick={() => { setMode('ADMIN'); setSecret(''); setError(''); }}
            className={`py-2.5 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 ${
              mode === 'ADMIN' ? 'bg-og-neon text-black' : 'text-og-muted hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> ADMIN
          </button>
        </div>

        <form onSubmit={handleLogin} className="bg-og-card border border-og-border rounded-2xl p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/40 text-red-400 text-xs leading-relaxed">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs text-og-muted mb-1.5">Registered Mobile Number</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-og-muted absolute left-3.5 top-3" />
              <input
                required
                type="tel"
                maxLength={10}
                value={mobile}
                onChange={e => setMobile(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full bg-og-charcoal border border-og-border rounded-xl pl-10 pr-4 py-2.5 text-sm focus:border-og-neon outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-og-muted mb-1.5">
              {mode === 'MEMBER' ? 'Member PIN (4–6 digits)' : 'Admin Password'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-og-muted absolute left-3.5 top-3" />
              <input
                required
                type="password"
                inputMode={mode === 'MEMBER' ? 'numeric' : 'text'}
                maxLength={mode === 'MEMBER' ? 6 : 64}
                value={secret}
                onChange={e => setSecret(e.target.value)}
                placeholder={mode === 'MEMBER' ? '••••••' : 'Enter admin password'}
                className="w-full bg-og-charcoal border border-og-border rounded-xl pl-10 pr-4 py-2.5 text-sm focus:border-og-neon outline-none"
              />
            </div>
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full py-3.5 rounded-xl bg-og-neon text-black font-bold text-sm hover:bg-og-neonHover transition disabled:opacity-50"
          >
            {loading ? 'Verifying...' : mode === 'MEMBER' ? 'Sign In to Gym' : 'Sign In as Admin'}
          </button>

          {mode === 'MEMBER' && (
            <div className="pt-2 text-center border-t border-og-border">
              <p className="text-xs text-og-muted">
                New to OG Fitness Lab?{' '}
                <Link to="/register" className="text-og-neon font-semibold hover:underline">
                  Register Here
                </Link>
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
