import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, CheckCircle2, ArrowLeft } from 'lucide-react';
import { memberService } from '../../services/memberService';

const GOALS = ['Weight Loss', 'Weight Gain', 'Muscle Building', 'General Fitness', 'Strength Training'];

export const RegisterPage: React.FC = () => {
  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    gender: 'Male',
    age: '',
    heightCm: '',
    currentWeightKg: '',
    targetWeightKg: '',
    fitnessGoal: 'Muscle Building',
    emergencyContact: '',
    preferredPlan: 'GENTS'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const res = await memberService.register({
        ...form,
        age: Number(form.age),
        heightCm: Number(form.heightCm),
        currentWeightKg: Number(form.currentWeightKg),
        targetWeightKg: Number(form.targetWeightKg)
      });
      setSubmittedMsg(res.message);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  if (submittedMsg) {
    return (
      <div className="min-h-screen bg-og-black text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-og-card border border-og-border rounded-2xl p-6 text-center space-y-4">
          <CheckCircle2 className="w-14 h-14 text-og-neon mx-auto" />
          <h2 className="text-xl font-bold">Registration Submitted</h2>
          <p className="text-og-muted text-sm leading-relaxed">{submittedMsg}</p>
          <Link
            to="/login"
            className="inline-block w-full py-3 rounded-xl bg-og-neon text-black font-bold hover:bg-og-neonHover transition"
          >
            Back to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-og-black text-white py-8 px-4">
      <div className="max-w-lg mx-auto">
        <Link to="/login" className="inline-flex items-center gap-2 text-sm text-og-muted hover:text-white mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Login
        </Link>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-og-neon/10 border border-og-neon/30">
            <Dumbbell className="w-6 h-6 text-og-neon" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">OG FITNESS LAB</h1>
            <p className="text-xs text-og-muted">New Member Registration</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-og-card border border-og-border rounded-2xl p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/40 text-red-400 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs text-og-muted mb-1">Full Name *</label>
            <input
              required
              type="text"
              value={form.fullName}
              onChange={e => setForm({ ...form, fullName: e.target.value })}
              className="w-full bg-og-charcoal border border-og-border rounded-xl px-3.5 py-2.5 text-sm focus:border-og-neon outline-none"
              placeholder="Enter full name"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-og-muted mb-1">Mobile Number *</label>
              <input
                required
                type="tel"
                maxLength={10}
                value={form.mobile}
                onChange={e => setForm({ ...form, mobile: e.target.value })}
                className="w-full bg-og-charcoal border border-og-border rounded-xl px-3.5 py-2.5 text-sm focus:border-og-neon outline-none"
                placeholder="10-digit mobile"
              />
            </div>
            <div>
              <label className="block text-xs text-og-muted mb-1">Gender *</label>
              <select
                value={form.gender}
                onChange={e =>
                  setForm({
                    ...form,
                    gender: e.target.value,
                    preferredPlan: e.target.value === 'Female' ? 'LADIES' : 'GENTS'
                  })
                }
                className="w-full bg-og-charcoal border border-og-border rounded-xl px-3.5 py-2.5 text-sm focus:border-og-neon outline-none"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-og-muted mb-1">Age *</label>
              <input
                required
                type="number"
                min={12}
                max={90}
                value={form.age}
                onChange={e => setForm({ ...form, age: e.target.value })}
                className="w-full bg-og-charcoal border border-og-border rounded-xl px-3.5 py-2.5 text-sm focus:border-og-neon outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-og-muted mb-1">Height (cm)</label>
              <input
                type="number"
                value={form.heightCm}
                onChange={e => setForm({ ...form, heightCm: e.target.value })}
                className="w-full bg-og-charcoal border border-og-border rounded-xl px-3.5 py-2.5 text-sm focus:border-og-neon outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-og-muted mb-1">Current Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={form.currentWeightKg}
                onChange={e => setForm({ ...form, currentWeightKg: e.target.value })}
                className="w-full bg-og-charcoal border border-og-border rounded-xl px-3.5 py-2.5 text-sm focus:border-og-neon outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-og-muted mb-1">Target Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={form.targetWeightKg}
                onChange={e => setForm({ ...form, targetWeightKg: e.target.value })}
                className="w-full bg-og-charcoal border border-og-border rounded-xl px-3.5 py-2.5 text-sm focus:border-og-neon outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-og-muted mb-1">Fitness Goal *</label>
            <select
              value={form.fitnessGoal}
              onChange={e => setForm({ ...form, fitnessGoal: e.target.value })}
              className="w-full bg-og-charcoal border border-og-border rounded-xl px-3.5 py-2.5 text-sm focus:border-og-neon outline-none"
            >
              {GOALS.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-og-muted mb-1">Preferred Membership Plan *</label>
            <select
              value={form.preferredPlan}
              onChange={e => setForm({ ...form, preferredPlan: e.target.value })}
              className="w-full bg-og-charcoal border border-og-border rounded-xl px-3.5 py-2.5 text-sm focus:border-og-neon outline-none"
            >
              <option value="GENTS">GENTS — ₹599 / month</option>
              <option value="LADIES">LADIES — ₹499 / month</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-og-muted mb-1">Emergency Contact Number *</label>
            <input
              required
              type="tel"
              maxLength={10}
              value={form.emergencyContact}
              onChange={e => setForm({ ...form, emergencyContact: e.target.value })}
              className="w-full bg-og-charcoal border border-og-border rounded-xl px-3.5 py-2.5 text-sm focus:border-og-neon outline-none"
              placeholder="10-digit emergency mobile"
            />
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full py-3.5 rounded-xl bg-og-neon text-black font-bold text-sm hover:bg-og-neonHover transition disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit Registration'}
          </button>
        </form>
      </div>
    </div>
  );
};
