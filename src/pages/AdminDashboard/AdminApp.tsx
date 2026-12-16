import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  LayoutDashboard, Users, UserPlus, CalendarCheck, CreditCard, Dumbbell,
  QrCode, Bell, Download, LogOut, RefreshCw, KeyRound, Check, X, Plus, Printer, Pencil, Trash2
} from 'lucide-react';
import { memberService } from '../../services/memberService';
import { attendanceService } from '../../services/attendanceService';
import { workoutService } from '../../services/workoutService';
import { paymentService } from '../../services/paymentService';
import { authService } from '../../services/authService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { downloadCsv } from '../../utils/exportCsv';
import { AdminOverviewData, MemberProfile, MembershipPlan, PaymentRecord, AttendanceRecord, ExerciseItem } from '../../types';

export const AdminApp: React.FC = () => {
  const [section, setSection] = useState<'DASHBOARD' | 'REGISTRATIONS' | 'MEMBERS' | 'ATTENDANCE' | 'QR' | 'PLANS' | 'PAYMENTS' | 'WORKOUTS' | 'NOTIFICATIONS'>('DASHBOARD');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [library, setLibrary] = useState<{ exercises: ExerciseItem[]; warmups: ExerciseItem[] }>({ exercises: [], warmups: [] });
  const [notifications, setNotifications] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  const [approvingMember, setApprovingMember] = useState<MemberProfile | null>(null);
  const [approveForm, setApproveForm] = useState({
    planName: 'GENTS',
    joiningDate: new Date().toISOString().slice(0, 10),
    expiryDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    initialPin: '',
    paymentReceived: true,
    paymentMethod: 'CASH'
  });

  const [qrToken, setQrToken] = useState<{ qrPayload: string; expiresAt: string } | null>(null);

  const [cashForm, setCashForm] = useState({
    memberId: '',
    amount: 599,
    paymentDate: new Date().toISOString().slice(0, 10),
    expiryDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  });

  const [assignForm, setAssignForm] = useState({
    memberId: '',
    goal: 'Muscle Building',
    dayOfWeek: 'ALL',
    muscleGroups: 'Chest, Triceps, Abs',
    notes: ''
  });

  const [newEx, setNewEx] = useState({
    libraryType: 'WORKOUT',
    name: '',
    muscleGroup: 'Chest',
    sets: 3,
    repsOrDuration: '10-12 reps',
    restSeconds: 60,
    videoUrl: ''
  });

  const navigate = useNavigate();

  const loadAll = async () => {
    const results = await Promise.allSettled([
      memberService.getAdminOverview(),
      memberService.listMembers('ALL'),
      memberService.getPlans(),
      paymentService.listAdminPayments(),
      attendanceService.listAdminAttendance(),
      workoutService.getLibrary(true),
      memberService.listNotifications()
    ]);

    if (results[1].status === 'rejected' && String(results[1].reason?.message).startsWith('UNAUTHORIZED')) {
      navigate('/login');
      return;
    }

    if (results[0].status === 'fulfilled') setOverview(results[0].value);
    if (results[1].status === 'fulfilled') setMembers(results[1].value);
    if (results[2].status === 'fulfilled') setPlans(results[2].value);
    if (results[3].status === 'fulfilled') setPayments(results[3].value);
    if (results[4].status === 'fulfilled') setAttendance(results[4].value);
    if (results[5].status === 'fulfilled') setLibrary(results[5].value);
    if (results[6].status === 'fulfilled') setNotifications(results[6].value);
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (section === 'QR' && !qrToken) {
      attendanceService.getStaticGymQR().then(res => {
        setQrToken({ qrPayload: res.qrPayload, expiresAt: res.expiresAt });
      }).catch(e => alert(e.message));
    }
  }, [section, qrToken]);

  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingMember || busy) return;
    setBusy(true);
    try {
      await memberService.approveMember({ memberId: approvingMember.memberId, ...approveForm });
      setApprovingMember(null);
      await loadAll();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResetPin = async (memberId: string) => {
    const newPin = prompt('Enter new 4 to 6 digit PIN for member:');
    if (!newPin) return;
    try {
      await memberService.resetMemberPin(memberId, newPin);
      alert('Member PIN updated successfully.');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleExtendExpiry = async (memberId: string, currentExpiry?: string) => {
    const next = prompt('Enter new expiry date (YYYY-MM-DD):', currentExpiry || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
    if (!next) return;
    try {
      await memberService.extendMembership(memberId, next);
      await loadAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCashSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await paymentService.recordCashPayment(cashForm);
      alert(`Cash payment recorded! Receipt: ${res.payment.receiptNo}`);
      await loadAll();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleEditPayment = async (p: PaymentRecord) => {
    const newAmt = prompt('Enter corrected amount (₹):', String(p.amount));
    if (!newAmt) return;
    const newDate = prompt('Enter payment date (YYYY-MM-DD):', p.paymentDate) || p.paymentDate;
    try {
      await paymentService.updatePayment({
        paymentId: p.paymentId,
        amount: Number(newAmt),
        paymentDate: newDate,
        method: p.method
      });
      await loadAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeletePayment = async (p: PaymentRecord) => {
    if (!confirm(`Delete payment ${p.receiptNo} (₹${p.amount})?`)) return;
    try {
      await paymentService.deletePayment(p.paymentId);
      await loadAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAssignWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await workoutService.assignWorkout(assignForm);
      alert('Workout plan assigned to member!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await workoutService.saveExercise(newEx);
      setNewEx({ ...newEx, name: '', videoUrl: '' });
      await loadAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    navigate('/login');
  };

  const pendingMembers = members.filter(m => m.status === 'PENDING');
  const filteredMembers = members.filter(
    m =>
      m.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(m.mobile).includes(searchQuery)
  );

  return (
    <div className="min-h-screen bg-og-black text-white pb-16">
      <header className="bg-og-charcoal border-b border-og-border px-4 py-3.5 flex items-center justify-between sticky top-0 z-30">
        <div>
          <span className="text-[11px] font-black tracking-widest text-og-neon">OG FITNESS LAB • ADMIN</span>
          <h1 className="text-base font-bold">Gym Control Center</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadAll} className="p-2 rounded-lg bg-og-card border border-og-border text-og-muted hover:text-white">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={handleLogout} className="p-2 rounded-lg bg-og-card border border-og-border text-red-400">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="bg-og-charcoal/70 border-b border-og-border px-4 py-2 flex gap-2 overflow-x-auto">
        {[
          { id: 'DASHBOARD', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'REGISTRATIONS', label: `Approvals (${pendingMembers.length})`, icon: UserPlus },
          { id: 'MEMBERS', label: 'Members', icon: Users },
          { id: 'QR', label: 'Gym Wall QR', icon: QrCode },
          { id: 'ATTENDANCE', label: 'Attendance', icon: CalendarCheck },
          { id: 'PAYMENTS', label: 'Payments & Cash', icon: CreditCard },
          { id: 'PLANS', label: 'Plans & Pricing', icon: CreditCard },
          { id: 'WORKOUTS', label: `Workouts (${library.exercises.length})`, icon: Dumbbell },
          { id: 'NOTIFICATIONS', label: 'Reminders', icon: Bell }
        ].map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setSection(item.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition ${
                section === item.id ? 'bg-og-neon text-black' : 'bg-og-card text-zinc-300 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      <main className="max-w-5xl mx-auto p-4 space-y-6">
        {section === 'DASHBOARD' && overview && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <p className="text-xs text-og-muted">Total Members</p>
                <p className="text-2xl font-black mt-1">{overview.kpis.totalMembers}</p>
              </div>
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <p className="text-xs text-og-muted">Active Members</p>
                <p className="text-2xl font-black text-og-neon mt-1">{overview.kpis.activeMembers}</p>
              </div>
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <p className="text-xs text-og-muted">Expired</p>
                <p className="text-2xl font-black text-red-400 mt-1">{overview.kpis.expiredMemberships}</p>
              </div>
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <p className="text-xs text-og-muted">Pending Approvals</p>
                <p className="text-2xl font-black text-amber-400 mt-1">{overview.kpis.pendingRegistrations}</p>
              </div>
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <p className="text-xs text-og-muted">Today’s Attendance</p>
                <p className="text-2xl font-black text-og-neon mt-1">{overview.kpis.todayAttendance}</p>
              </div>
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <p className="text-xs text-og-muted">Monthly Collections</p>
                <p className="text-2xl font-black mt-1">₹{overview.kpis.monthlyCollections}</p>
              </div>
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <p className="text-xs text-og-muted">Cash Collections</p>
                <p className="text-xl font-bold text-zinc-200 mt-1">₹{overview.kpis.cashCollections}</p>
              </div>
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <p className="text-xs text-og-muted">Online Collections</p>
                <p className="text-xl font-bold text-og-neon mt-1">₹{overview.kpis.onlineCollections}</p>
              </div>
            </div>

            <div className="bg-og-card border border-og-border rounded-2xl p-5">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-sm font-bold">6-Month Revenue & Attendance Trend</h2>
                <button
                  onClick={() => downloadCsv('OG_Fitness_Monthly_Report', overview.monthlySeries)}
                  className="px-3 py-1.5 rounded-lg bg-og-charcoal border border-og-border text-xs flex items-center gap-1.5 hover:border-og-neon"
                >
                  <Download className="w-3.5 h-3.5 text-og-neon" /> Export CSV
                </button>
              </div>
              <div className="grid grid-cols-6 gap-3 items-end h-36 pt-4">
                {overview.monthlySeries.map(m => (
                  <div key={m.month} className="flex flex-col items-center gap-1">
                    <span className="text-[10px] text-og-neon font-bold">₹{m.revenue}</span>
                    <div
                      style={{ height: `${Math.min(100, Math.max(15, (m.revenue / 20000) * 100))}%` }}
                      className="w-full max-w-[36px] bg-og-neon rounded-t-lg"
                    />
                    <span className="text-[10px] text-zinc-300">{m.attendance} check-ins</span>
                    <span className="text-[10px] text-og-muted">{m.month}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-og-card border border-og-border rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold">Upcoming Membership Expiries (Next 5 Days)</h2>
              {overview.upcomingExpiries.length === 0 ? (
                <p className="text-xs text-og-muted">No memberships expiring in the next 5 days.</p>
              ) : (
                overview.upcomingExpiries.map(u => (
                  <div key={u.memberId} className="flex items-center justify-between text-xs p-3 rounded-xl bg-og-charcoal">
                    <div>
                      <p className="font-bold">{u.fullName} ({u.mobile})</p>
                      <p className="text-amber-400">Expires: {u.expiryDate}</p>
                    </div>
                    <button
                      onClick={() => handleExtendExpiry(u.memberId, u.expiryDate)}
                      className="px-3 py-1.5 rounded-lg bg-og-neon text-black font-bold"
                    >
                      Extend
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {section === 'REGISTRATIONS' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Pending Member Approvals ({pendingMembers.length})</h2>
            {pendingMembers.length === 0 ? (
              <div className="bg-og-card border border-og-border rounded-2xl p-6 text-center text-xs text-og-muted">
                No pending registrations.
              </div>
            ) : (
              pendingMembers.map(m => (
                <div key={m.memberId} className="bg-og-card border border-og-border rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1 text-xs">
                    <p className="text-base font-bold text-white">{m.fullName}</p>
                    <p className="text-og-muted">Mobile: <strong className="text-white">{m.mobile}</strong> • Gender: {m.gender} • Age: {m.age}</p>
                    <p className="text-og-muted">Goal: <span className="text-og-neon">{m.fitnessGoal}</span> • Plan: <strong>{m.preferredPlan}</strong></p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setApprovingMember(m);
                        setApproveForm({
                          ...approveForm,
                          planName: m.preferredPlan || (m.gender === 'Female' ? 'LADIES' : 'GENTS')
                        });
                      }}
                      className="px-4 py-2 rounded-xl bg-og-neon text-black text-xs font-bold flex items-center gap-1"
                    >
                      <Check className="w-4 h-4" /> Approve
                    </button>
                    <button
                      onClick={() => memberService.rejectMember(m.memberId).then(loadAll)}
                      className="px-4 py-2 rounded-xl bg-red-500/15 border border-red-500/40 text-red-400 text-xs font-bold flex items-center gap-1"
                    >
                      <X className="w-4 h-4" /> Reject
                    </button>
                  </div>
                </div>
              ))
            )}

            {approvingMember && (
              <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
                <form onSubmit={handleApproveSubmit} className="bg-og-card border border-og-neon/50 rounded-2xl p-6 max-w-md w-full space-y-4">
                  <h3 className="text-base font-bold">Approve {approvingMember.fullName}</h3>
                  <div>
                    <label className="block text-xs text-og-muted mb-1">Membership Plan</label>
                    <select
                      value={approveForm.planName}
                      onChange={e => setApproveForm({ ...approveForm, planName: e.target.value })}
                      className="w-full bg-og-charcoal border border-og-border rounded-xl px-3 py-2 text-sm"
                    >
                      <option value="GENTS">GENTS (₹599/mo)</option>
                      <option value="LADIES">LADIES (₹499/mo)</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-og-muted mb-1">Joining Date</label>
                      <input
                        required
                        type="date"
                        value={approveForm.joiningDate}
                        onChange={e => setApproveForm({ ...approveForm, joiningDate: e.target.value })}
                        className="w-full bg-og-charcoal border border-og-border rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-og-muted mb-1">Expiry Date</label>
                      <input
                        required
                        type="date"
                        value={approveForm.expiryDate}
                        onChange={e => setApproveForm({ ...approveForm, expiryDate: e.target.value })}
                        className="w-full bg-og-charcoal border border-og-border rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-og-muted mb-1">Set Initial Member PIN (4–6 digits) *</label>
                    <input
                      required
                      type="text"
                      inputMode="numeric"
                      pattern="\d{4,6}"
                      maxLength={6}
                      placeholder="e.g. 1234"
                      value={approveForm.initialPin}
                      onChange={e => setApproveForm({ ...approveForm, initialPin: e.target.value })}
                      className="w-full bg-og-charcoal border border-og-border rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={approveForm.paymentReceived}
                      onChange={e => setApproveForm({ ...approveForm, paymentReceived: e.target.checked })}
                      className="accent-[#39FF14]"
                    />
                    Initial fee collected in CASH now (auto-generate receipt)
                  </label>
                  <div className="flex gap-2 pt-2">
                    <button disabled={busy} type="submit" className="flex-1 py-2.5 rounded-xl bg-og-neon text-black font-bold text-xs disabled:opacity-50">
                      {busy ? 'Approving...' : 'Confirm & Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setApprovingMember(null)}
                      className="px-4 py-2.5 rounded-xl bg-og-charcoal text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {section === 'MEMBERS' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <input
                type="text"
                placeholder="Search member by name or mobile..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="flex-1 bg-og-card border border-og-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-og-neon"
              />
              <button
                onClick={() => downloadCsv('OG_Fitness_Members', filteredMembers)}
                className="px-4 py-2.5 rounded-xl bg-og-card border border-og-border text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-4 h-4 text-og-neon" /> Export Members CSV
              </button>
            </div>

            <div className="space-y-3">
              {filteredMembers.map(m => (
                <div key={m.memberId} className="bg-og-card border border-og-border rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm">{m.fullName}</span>
                      <StatusBadge status={m.effectiveStatus || m.status} />
                    </div>
                    <p className="text-xs text-og-muted">
                      ID: {m.memberId} • Mobile: {m.mobile} • Plan: {m.preferredPlan} • Expiry: {m.expiryDate || '--'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <button
                      onClick={() => handleResetPin(m.memberId)}
                      className="px-3 py-1.5 rounded-lg bg-og-charcoal border border-og-border flex items-center gap-1 hover:border-og-neon"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-og-neon" /> Reset PIN
                    </button>
                    <button
                      onClick={() => handleExtendExpiry(m.memberId, m.expiryDate)}
                      className="px-3 py-1.5 rounded-lg bg-og-charcoal border border-og-border hover:border-og-neon"
                    >
                      Extend Expiry
                    </button>
                    <button
                      onClick={() => attendanceService.markManualAttendance(m.memberId).then(() => { alert('Attendance marked!'); loadAll(); }).catch(e => alert(e.message))}
                      className="px-3 py-1.5 rounded-lg bg-og-neon/15 text-og-neon font-bold"
                    >
                      Mark Present
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PERMANENT PRINTABLE STATIC GYM QR */}
        {section === 'QR' && (
          <div className="bg-og-card border border-og-border rounded-2xl p-8 max-w-md mx-auto text-center space-y-5">
            <h2 className="text-xl font-black tracking-wide text-og-neon">PERMANENT GYM WALL QR</h2>
            <p className="text-xs text-og-muted">
              This QR code does not expire. Print and paste it at the OG FITNESS LAB entrance for members to scan daily.
            </p>
            {qrToken ? (
              <div id="printable-qr" className="bg-white p-6 rounded-2xl inline-block text-black">
                <p className="font-black text-lg mb-2 tracking-wider">OG FITNESS LAB</p>
                <QRCodeSVG value={qrToken.qrPayload} size={240} />
                <p className="text-xs font-extrabold mt-2 tracking-wide">SCAN TO MARK ATTENDANCE</p>
              </div>
            ) : (
              <p className="text-xs text-og-muted">Loading Permanent Gym QR...</p>
            )}
            <div className="flex flex-col gap-2">
              <button
                onClick={() => window.print()}
                className="w-full py-3.5 rounded-xl bg-og-neon text-black font-black text-xs flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" /> Print / Save QR Poster (PDF)
              </button>
              <button
                onClick={async () => {
                  if (!confirm('Generate a brand-new static QR code? Any previously printed QR poster will stop working.')) return;
                  const res = await attendanceService.rotateStaticGymQR();
                  setQrToken({ qrPayload: res.qrPayload, expiresAt: res.expiresAt });
                }}
                className="w-full py-2.5 rounded-xl bg-og-charcoal border border-og-border text-og-muted hover:text-white text-xs"
              >
                Replace / Generate New Wall QR
              </button>
            </div>
          </div>
        )}

        {section === 'ATTENDANCE' && (
          <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-base font-bold">Attendance Records</h2>
              <button onClick={() => downloadCsv('OG_Fitness_Attendance', attendance)} className="px-3 py-1.5 rounded-lg bg-og-charcoal text-xs flex items-center gap-1">
                <Download className="w-3.5 h-3.5 text-og-neon" /> Export CSV
              </button>
            </div>
            {attendance.map(a => (
              <div key={a.attendanceId} className="flex justify-between text-xs py-2.5 border-b border-og-border last:border-0">
                <div>
                  <p className="font-bold">{a.memberName} ({a.memberId})</p>
                  <p className="text-og-muted">{a.date} at {a.checkInTime}</p>
                </div>
                <span className="text-og-neon font-bold">{a.method}</span>
              </div>
            ))}
          </div>
        )}

        {/* PAYMENTS WITH EDIT & DELETE */}
        {section === 'PAYMENTS' && (
          <div className="space-y-6">
            <form onSubmit={handleCashSubmit} className="bg-og-card border border-og-border rounded-2xl p-5 space-y-4">
              <h2 className="text-base font-bold text-og-neon">Record Cash Payment</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-og-muted mb-1">Select Member *</label>
                  <select
                    required
                    value={cashForm.memberId}
                    onChange={e => {
                      const m = members.find(x => x.memberId === e.target.value);
                      setCashForm({
                        ...cashForm,
                        memberId: e.target.value,
                        amount: m?.preferredPlan === 'LADIES' ? 499 : 599
                      });
                    }}
                    className="w-full bg-og-charcoal border border-og-border rounded-xl px-3 py-2.5 text-sm"
                  >
                    <option value="">-- Choose Member --</option>
                    {members.filter(m => m.status !== 'REJECTED').map(m => (
                      <option key={m.memberId} value={m.memberId}>
                        {m.fullName} ({m.mobile})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-og-muted mb-1">Amount Received (₹) *</label>
                  <input
                    required
                    type="number"
                    value={cashForm.amount}
                    onChange={e => setCashForm({ ...cashForm, amount: Number(e.target.value) })}
                    className="w-full bg-og-charcoal border border-og-border rounded-xl px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-og-muted mb-1">Payment Date *</label>
                  <input
                    required
                    type="date"
                    value={cashForm.paymentDate}
                    onChange={e => setCashForm({ ...cashForm, paymentDate: e.target.value })}
                    className="w-full bg-og-charcoal border border-og-border rounded-xl px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-og-muted mb-1">New Membership Expiry Date *</label>
                  <input
                    required
                    type="date"
                    value={cashForm.expiryDate}
                    onChange={e => setCashForm({ ...cashForm, expiryDate: e.target.value })}
                    className="w-full bg-og-charcoal border border-og-border rounded-xl px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
              <button disabled={busy} type="submit" className="px-6 py-3 rounded-xl bg-og-neon text-black font-bold text-xs disabled:opacity-50">
                {busy ? 'Saving...' : 'Confirm Cash Payment & Generate Receipt'}
              </button>
            </form>

            <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold">All Payment Transactions ({payments.length})</h3>
                <button onClick={() => downloadCsv('OG_Fitness_Payments', payments)} className="px-3 py-1.5 rounded-lg bg-og-charcoal text-xs flex items-center gap-1">
                  <Download className="w-3.5 h-3.5 text-og-neon" /> Export CSV
                </button>
              </div>
              {payments.map(p => (
                <div key={p.paymentId} className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 text-xs py-2.5 border-b border-og-border last:border-0">
                  <div>
                    <p className="font-bold">{p.memberName} — ₹{p.amount} ({p.method})</p>
                    <p className="text-og-muted">Receipt: {p.receiptNo} • {p.paymentDate}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-og-neon font-bold mr-1">{p.status}</span>
                    <button
                      onClick={() => handleEditPayment(p)}
                      className="px-2.5 py-1 rounded-lg bg-og-charcoal border border-og-border hover:border-og-neon flex items-center gap-1"
                    >
                      <Pencil className="w-3 h-3 text-og-neon" /> Edit
                    </button>
                    <button
                      onClick={() => handleDeletePayment(p)}
                      className="px-2.5 py-1 rounded-lg bg-red-500/15 border border-red-500/40 text-red-400 flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'PLANS' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plans.map(plan => (
              <div key={plan.planId} className="bg-og-card border border-og-border rounded-2xl p-5 space-y-3">
                <h3 className="text-lg font-black text-og-neon">{plan.name}</h3>
                <p className="text-2xl font-bold">₹{plan.price} <span className="text-xs text-og-muted">/ {plan.durationDays} days</span></p>
                <button
                  onClick={() => {
                    const nextPrice = prompt(`Enter new monthly fee (₹) for ${plan.name}:`, String(plan.price));
                    if (nextPrice) memberService.updatePlan(plan.planId, Number(nextPrice), plan.durationDays).then(loadAll);
                  }}
                  className="px-4 py-2 rounded-xl bg-og-charcoal border border-og-border text-xs font-bold hover:border-og-neon"
                >
                  Edit Price
                </button>
              </div>
            ))}
          </div>
        )}

        {section === 'WORKOUTS' && (
          <div className="space-y-6">
            <form onSubmit={handleAssignWorkout} className="bg-og-card border border-og-border rounded-2xl p-5 space-y-3">
              <h2 className="text-base font-bold text-og-neon">Assign Goal-Based Workout Plan</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <select
                  required
                  value={assignForm.memberId}
                  onChange={e => setAssignForm({ ...assignForm, memberId: e.target.value })}
                  className="bg-og-charcoal border border-og-border rounded-xl px-3 py-2.5 text-sm"
                >
                  <option value="">-- Select Member --</option>
                  {members.filter(m => m.status === 'ACTIVE').map(m => (
                    <option key={m.memberId} value={m.memberId}>{m.fullName} ({m.fitnessGoal})</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Muscle Groups (e.g. Chest, Triceps, Abs)"
                  value={assignForm.muscleGroups}
                  onChange={e => setAssignForm({ ...assignForm, muscleGroups: e.target.value })}
                  className="bg-og-charcoal border border-og-border rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
              <textarea
                placeholder="Coach instructions, progressive overload targets, rest intervals..."
                value={assignForm.notes}
                onChange={e => setAssignForm({ ...assignForm, notes: e.target.value })}
                className="w-full bg-og-charcoal border border-og-border rounded-xl px-3 py-2 text-sm"
                rows={2}
              />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-og-neon text-black font-bold text-xs">
                Assign Plan to Member
              </button>
            </form>

            <form onSubmit={handleAddExercise} className="bg-og-card border border-og-border rounded-2xl p-5 space-y-3">
              <h2 className="text-base font-bold flex items-center gap-1.5"><Plus className="w-4 h-4 text-og-neon" /> Add Exercise or Warm-up</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <select
                  value={newEx.libraryType}
                  onChange={e => setNewEx({ ...newEx, libraryType: e.target.value })}
                  className="bg-og-charcoal border border-og-border rounded-xl px-3 py-2 text-xs"
                >
                  <option value="WORKOUT">Workout Library</option>
                  <option value="WARMUP">Warm-up Library</option>
                </select>
                <select
                  value={newEx.muscleGroup}
                  onChange={e => setNewEx({ ...newEx, muscleGroup: e.target.value })}
                  className="bg-og-charcoal border border-og-border rounded-xl px-3 py-2 text-xs"
                >
                  {['Chest', 'Back', 'Biceps', 'Triceps', 'Shoulders', 'Legs', 'Abs', 'Cardio'].map(g => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Exercise Name"
                  value={newEx.name}
                  onChange={e => setNewEx({ ...newEx, name: e.target.value })}
                  className="bg-og-charcoal border border-og-border rounded-xl px-3 py-2 text-xs"
                />
                <input
                  placeholder="Demo Video URL (optional)"
                  value={newEx.videoUrl}
                  onChange={e => setNewEx({ ...newEx, videoUrl: e.target.value })}
                  className="bg-og-charcoal border border-og-border rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <button type="submit" className="px-5 py-2 rounded-xl bg-og-neon text-black font-bold text-xs">
                Save to Library
              </button>
            </form>

            <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-2">
              <h3 className="text-sm font-bold">Active Exercise Library ({library.exercises.length} exercises across all groups)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-96 overflow-y-auto">
                {library.exercises.map(ex => (
                  <div key={ex.exerciseId} className="p-2.5 rounded-xl bg-og-charcoal border border-og-border flex justify-between items-center text-xs">
                    <div>
                      <p className="font-bold">{ex.name}</p>
                      <p className="text-[11px] text-og-neon">{ex.muscleGroup}</p>
                    </div>
                    <button
                      onClick={() => workoutService.deleteExercise('WORKOUT', ex.exerciseId!).then(loadAll)}
                      className="text-red-400 hover:text-red-300 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'NOTIFICATIONS' && (
          <div className="bg-og-card border border-og-border rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-base font-bold">Automated Expiry Reminders</h2>
                <p className="text-xs text-og-muted">Runs daily at 9:00 AM IST (5 days before, 2 days before, on expiry, and overdue).</p>
              </div>
              <button
                onClick={() => memberService.runRemindersNow().then(() => { alert('Reminder check executed!'); loadAll(); })}
                className="px-4 py-2 rounded-xl bg-og-neon text-black font-bold text-xs"
              >
                Run Reminder Check Now
              </button>
            </div>
            <div className="space-y-2">
              {notifications.map((n: any) => (
                <div key={n.notificationId} className="p-3 rounded-xl bg-og-charcoal text-xs flex justify-between gap-3">
                  <div>
                    <p className="font-bold text-og-neon">{n.type} • {n.mobile}</p>
                    <p className="text-zinc-300 mt-0.5">{n.message}</p>
                  </div>
                  <span className="text-og-muted shrink-0">{n.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
