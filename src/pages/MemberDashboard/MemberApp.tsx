import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Home, QrCode, Dumbbell, TrendingUp, CreditCard, User, LogOut,
  AlertTriangle, CheckCircle2, Camera, RefreshCw, ShieldAlert
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { memberService } from '../../services/memberService';
import { attendanceService } from '../../services/attendanceService';
import { workoutService } from '../../services/workoutService';
import { paymentService } from '../../services/paymentService';
import { authService } from '../../services/authService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { MuscleBodyMap } from '../../components/workouts/MuscleBodyMap';
import { ExerciseDetailModal } from '../../components/workouts/ExerciseDetailModal';
import { ExerciseItem } from '../../types';

const MUSCLE_CATEGORIES = [
  'General',
  'Warmup',
  'Full Body',
  'Chest',
  'Back',
  'Biceps',
  'Triceps',
  'Shoulders',
  'Legs',
  'Abs',
  'Cardio'
];

interface MonthlyStats {
  month: string;
  visits: number;
  daysElapsed: number;
  daysInMonth: number;
  percentSoFar: number;
}

interface RecentSession {
  attendanceId: string;
  date: string;
  day: string;
  checkInTime?: string;
  groups: string[];
}

export const MemberApp: React.FC = () => {
  const [tab, setTab] = useState<'HOME' | 'ATTENDANCE' | 'WORKOUTS' | 'PROGRESS' | 'PAYMENTS' | 'PROFILE'>('HOME');
  const [data, setData] = useState<any>(null);
  const [library, setLibrary] = useState<{ exercises: ExerciseItem[]; warmups: ExerciseItem[] }>({ exercises: [], warmups: [] });
  const [loading, setLoading] = useState(true);
  const [selectedLibGroup, setSelectedLibGroup] = useState<string>('ALL');
  const [activeExercise, setActiveExercise] = useState<ExerciseItem | null>(null);

  const [scanSuccessMsg, setScanSuccessMsg] = useState('');
  const [lastAttendanceId, setLastAttendanceId] = useState('');
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats | null>(null);
  const [recentSessions, setRecentSessions] = useState<RecentSession[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [sessionExercises, setSessionExercises] = useState<ExerciseItem[]>([]);
  const [scanError, setScanError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);

  const scannerRef = useRef<Html5Qrcode | null>(null);

  const [weightInput, setWeightInput] = useState('');
  const [waistInput, setWaistInput] = useState('');
  const [progressNote, setProgressNote] = useState('');
  const [photoBase64, setPhotoBase64] = useState('');
  const [photoMime, setPhotoMime] = useState('');
  const [viewedPhoto, setViewedPhoto] = useState<string | null>(null);

  const navigate = useNavigate();

  const loadAll = async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      memberService.getMemberDashboard(),
      workoutService.getLibrary(false)
    ]);
    if (results[0].status === 'rejected' && String(results[0].reason?.message).startsWith('UNAUTHORIZED')) {
      navigate('/login');
      return;
    }
    if (results[0].status === 'fulfilled') {
      setData(results[0].value);
      if (results[0].value?.profile?.currentWeightKg) setWeightInput(String(results[0].value.profile.currentWeightKg));
    }
    if (results[1].status === 'fulfilled') setLibrary(results[1].value);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (tab !== 'ATTENDANCE' || scanSuccessMsg || data?.profile?.status === 'EXPIRED') {
      stopScanner();
    }
    return () => {
      stopScanner();
    };
  }, [tab, scanSuccessMsg, data?.profile?.status]);

  const startRearCamera = async () => {
    setScanError('');
    await stopScanner();

    const scanner = new Html5Qrcode('qr-reader');
    scannerRef.current = scanner;
    setCameraActive(true);

    const config = { fps: 10, qrbox: { width: 240, height: 240 } };
    const onDecoded = async (decodedText: string) => {
      try {
        setScanError('');
        await stopScanner();
        const res: any = await attendanceService.markByQR(decodedText);
        setScanSuccessMsg(res.message || 'Attendance marked for today!');
        setLastAttendanceId(res.attendance?.attendanceId || '');
        if (res.monthlyStats) setMonthlyStats(res.monthlyStats);
        if (res.recentSessions) setRecentSessions(res.recentSessions);
        loadAll();
      } catch (err: any) {
        setScanError(err.message || 'QR verification failed');
      }
    };

    try {
      // Strictly forces the rear (back) camera on Android and iOS
      await scanner.start({ facingMode: { exact: 'environment' } }, config, onDecoded, () => {});
    } catch {
      try {
        // Safe fallback if a device/browser rejects exact constraints
        await scanner.start({ facingMode: 'environment' }, config, onDecoded, () => {});
      } catch (err: any) {
        setCameraActive(false);
        setScanError(
          err?.message?.includes('Permission') || err?.name === 'NotAllowedError'
            ? 'Camera permission denied. Open this link in Chrome/Safari and allow camera access.'
            : 'Unable to open rear camera. Please allow camera access and try again.'
        );
      }
    }
  };

  const toggleGroup = (group: string) => {
    const next = selectedGroups.includes(group)
      ? selectedGroups.filter(g => g !== group)
      : [...selectedGroups, group];
    setSelectedGroups(next);

    const matched =
      group === 'Full Body' || next.includes('Full Body')
        ? library.exercises.slice(0, 12)
        : library.exercises.filter(ex => next.includes(ex.muscleGroup));

    setSessionExercises(matched.map(m => ({ ...m, completed: false })));
  };

  const toggleExerciseDone = (idx: number) => {
    setSessionExercises(prev => prev.map((item, i) => (i === idx ? { ...item, completed: !item.completed } : item)));
  };

  const handleSaveWorkoutHistory = async () => {
    try {
      await workoutService.saveMemberSession({
        attendanceId: lastAttendanceId,
        muscleGroups: selectedGroups,
        exercises: sessionExercises
      });
      alert('Workout session saved to your history!');
      setScanSuccessMsg('');
      setSelectedGroups([]);
      setSessionExercises([]);
      loadAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handlePayOnline = async () => {
    try {
      const order = await paymentService.createOrder();
      const rzp = new (window as any).Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'OG FITNESS LAB',
        description: `${order.planName} Monthly Renewal`,
        order_id: order.orderId,
        prefill: { name: order.memberName, contact: order.memberMobile },
        theme: { color: '#39FF14' },
        handler: async (response: any) => {
          await paymentService.verifyOrder({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature
          });
          alert('Payment verified! Your membership has been renewed.');
          loadAll();
        }
      });
      rzp.open();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleEnableAutopay = async () => {
    try {
      const sub = await paymentService.createAutopay();
      const rzp = new (window as any).Razorpay({
        key: sub.keyId,
        subscription_id: sub.subscriptionId,
        name: 'OG FITNESS LAB',
        description: 'Monthly Recurring Membership Autopay',
        theme: { color: '#39FF14' },
        handler: () => {
          alert('Autopay mandate authorized! Your membership will auto-renew monthly.');
          loadAll();
        }
      });
      rzp.open();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCancelAutopay = async () => {
    if (!data?.profile?.razorpaySubId) return;
    if (!confirm('Cancel your monthly autopay mandate?')) return;
    try {
      await paymentService.cancelAutopay(data.profile.razorpaySubId);
      alert('Autopay cancelled.');
      loadAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      const [meta, b64] = result.split(',');
      setPhotoMime(meta.match(/:(.*?);/)?.[1] || 'image/jpeg');
      setPhotoBase64(b64);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await memberService.logProgress({
        weightKg: Number(weightInput),
        waistCm: waistInput ? Number(waistInput) : undefined,
        notes: progressNote,
        photoBase64,
        photoMimeType: photoMime
      });
      setPhotoBase64('');
      setProgressNote('');
      alert('Progress updated!');
      loadAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleViewPrivatePhoto = async (progressId: string) => {
    try {
      const res = await memberService.getProgressPhoto(progressId);
      setViewedPhoto(`data:${res.mimeType};base64,${res.base64}`);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    navigate('/login');
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-og-black text-white flex items-center justify-center">
        <RefreshCw className="w-7 h-7 text-og-neon animate-spin" />
      </div>
    );
  }

  const { profile, stats, todayWorkout, dietPlan } = data;
  const isExpired = profile.status === 'EXPIRED';
  const filteredLibrary =
    selectedLibGroup === 'ALL'
      ? library.exercises
      : library.exercises.filter(e => e.muscleGroup === selectedLibGroup);

  return (
    <div className="min-h-screen bg-og-black text-white pb-24">
      <header className="bg-og-charcoal border-b border-og-border px-4 py-3.5 flex items-center justify-between sticky top-0 z-30">
        <div>
          <span className="text-xs font-black tracking-widest text-og-neon">OG FITNESS LAB</span>
          <h1 className="text-sm font-bold text-white">Welcome, {profile.fullName}</h1>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={profile.status} />
          <button onClick={handleLogout} className="p-2 rounded-lg bg-og-card border border-og-border text-og-muted hover:text-white">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {isExpired && (
        <div className="bg-red-600/20 border-b border-red-500 px-4 py-4 space-y-2">
          <div className="flex items-center gap-2 text-red-400 font-black text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            YOUR MEMBERSHIP HAS EXPIRED
          </div>
          <p className="text-xs text-zinc-200">
            Expired on <strong>{profile.expiryDate}</strong> • Outstanding Fee: <strong>₹{profile.planPrice}</strong>
          </p>
          <button
            onClick={() => setTab('PAYMENTS')}
            className="w-full py-2.5 rounded-xl bg-og-neon text-black font-bold text-xs"
          >
            Renew Membership Now
          </button>
        </div>
      )}

      {profile.status === 'EXPIRING_SOON' && (
        <div className="bg-amber-500/15 border-b border-amber-500/40 px-4 py-2.5 flex items-center justify-between text-xs">
          <span className="text-amber-300">
            Membership expires in <strong>{profile.daysRemaining} day(s)</strong> ({profile.expiryDate})
          </span>
          <button onClick={() => setTab('PAYMENTS')} className="text-og-neon font-bold underline">
            Renew
          </button>
        </div>
      )}

      <main className="max-w-xl mx-auto p-4 space-y-5">
        {tab === 'HOME' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <p className="text-[11px] text-og-muted">Plan & Expiry</p>
                <p className="text-base font-extrabold text-og-neon mt-0.5">{profile.preferredPlan}</p>
                <p className="text-xs text-zinc-300 mt-1">{profile.expiryDate || 'Not set'}</p>
              </div>
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <p className="text-[11px] text-og-muted">Total Attendance</p>
                <p className="text-2xl font-black text-white mt-0.5">{stats.totalAttendance}</p>
                <p className="text-[11px] text-og-neon mt-1">Sessions logged</p>
              </div>
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <p className="text-[11px] text-og-muted">Current Weight</p>
                <p className="text-xl font-extrabold text-white mt-0.5">{profile.currentWeightKg || '--'} kg</p>
              </div>
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <p className="text-[11px] text-og-muted">Target Weight</p>
                <p className="text-xl font-extrabold text-og-neon mt-0.5">{profile.targetWeightKg || '--'} kg</p>
              </div>
            </div>

            <button
              disabled={isExpired}
              onClick={() => setTab('ATTENDANCE')}
              className="w-full py-4 rounded-2xl bg-og-neon text-black font-black text-sm flex items-center justify-center gap-2 shadow-lg disabled:opacity-40"
            >
              <QrCode className="w-5 h-5" />
              {isExpired ? 'RENEW MEMBERSHIP TO SCAN ATTENDANCE' : 'SCAN ATTENDANCE QR'}
            </button>

            <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">Today’s Assigned Plan</h2>
                <span className="text-[11px] text-og-neon font-semibold">{profile.fitnessGoal}</span>
              </div>
              {todayWorkout ? (
                <div className="text-xs text-zinc-300 space-y-1">
                  <p className="font-bold text-white">{todayWorkout.muscleGroups}</p>
                  <p className="text-og-muted">{todayWorkout.notes}</p>
                </div>
              ) : (
                <p className="text-xs text-og-muted">No coach plan assigned yet. Scan QR to pick today’s workout!</p>
              )}
            </div>

            <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-3">
              <h2 className="text-sm font-bold">Recent Workout History</h2>
              {stats.workoutHistory.length === 0 ? (
                <p className="text-xs text-og-muted">No workout sessions recorded yet.</p>
              ) : (
                stats.workoutHistory.slice(0, 5).map((w: any) => (
                  <div key={w.sessionId} className="flex justify-between items-center text-xs border-b border-og-border pb-2 last:border-0">
                    <span className="font-semibold text-white">{w.muscleGroups}</span>
                    <span className="text-og-muted">{w.date}</span>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {tab === 'ATTENDANCE' && (
          <div className="space-y-4">
            {isExpired ? (
              <div className="bg-og-card border border-red-500/40 rounded-2xl p-6 text-center space-y-3">
                <ShieldAlert className="w-12 h-12 text-red-400 mx-auto" />
                <h2 className="text-lg font-bold">Attendance Blocked</h2>
                <p className="text-xs text-og-muted">Your membership is expired. Please renew to check in.</p>
                <button onClick={() => setTab('PAYMENTS')} className="px-5 py-2.5 rounded-xl bg-og-neon text-black text-xs font-bold">
                  Go to Payments
                </button>
              </div>
            ) : !scanSuccessMsg ? (
              <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-3">
                <h2 className="text-base font-bold text-center">Scan Gym Entrance QR</h2>
                <p className="text-xs text-og-muted text-center">Tap below to open your rear camera and scan the QR poster</p>
                {scanError && (
                  <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-400 text-xs text-center">
                    {scanError}
                  </div>
                )}
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={startRearCamera}
                    className="w-full py-3.5 rounded-xl bg-og-neon text-black font-black text-sm flex items-center justify-center gap-2"
                  >
                    <Camera className="w-5 h-5" />
                    Open Rear Camera & Scan QR
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopScanner}
                    className="w-full py-2 rounded-xl bg-og-charcoal border border-og-border text-zinc-300 text-xs font-bold"
                  >
                    Stop Camera
                  </button>
                )}
                <div id="qr-reader" className="rounded-xl overflow-hidden bg-black min-h-[20px]" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-og-neon/15 border border-og-neon rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-7 h-7 text-og-neon shrink-0" />
                    <div>
                      <p className="text-sm font-black text-og-neon">{scanSuccessMsg}</p>
                      <p className="text-xs text-zinc-300">Select your muscle groups below to log today’s training.</p>
                    </div>
                  </div>

                  {monthlyStats && (
                    <div className="pt-3 border-t border-og-neon/25 text-center">
                      <p className="text-3xl font-black text-white">{monthlyStats.percentSoFar}%</p>
                      <p className="text-xs text-zinc-300">
                        {monthlyStats.visits} of {monthlyStats.daysElapsed} days this month
                      </p>
                      <div className="mt-2 h-2 w-full rounded-full bg-og-charcoal overflow-hidden">
                        <div
                          className="h-full rounded-full bg-og-neon transition-all duration-500"
                          style={{ width: `${Math.min(100, monthlyStats.percentSoFar)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-3">
                  <h2 className="text-base font-black tracking-wide text-og-neon">WHAT ARE YOU TRAINING TODAY?</h2>
                  <div className="flex flex-wrap gap-2">
                    {MUSCLE_CATEGORIES.map(cat => {
                      const active = selectedGroups.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleGroup(cat)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                            active
                              ? 'bg-og-neon text-black border-og-neon'
                              : 'bg-og-charcoal text-zinc-300 border-og-border hover:border-og-neon/50'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {sessionExercises.length > 0 && (
                  <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-3">
                    <h3 className="text-sm font-bold">Exercises ({sessionExercises.filter(e => e.completed).length}/{sessionExercises.length} Completed)</h3>
                    <div className="space-y-2.5">
                      {sessionExercises.map((ex, idx) => (
                        <div
                          key={ex.exerciseId || idx}
                          onClick={() => toggleExerciseDone(idx)}
                          className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between ${
                            ex.completed ? 'bg-og-neon/10 border-og-neon/50' : 'bg-og-charcoal border-og-border'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-bold">{ex.name}</p>
                            <p className="text-[11px] text-og-muted">
                              {ex.muscleGroup} • {ex.sets} sets × {ex.repsOrDuration} • Rest {ex.restSeconds}s
                            </p>
                            {ex.videoUrl && (
                              <a
                                href={ex.videoUrl}
                                target="_blank"
                                rel="noreferrer"
                                onClick={e => e.stopPropagation()}
                                className="text-[11px] text-og-neon underline mt-1 inline-block"
                              >
                                Watch Demo Video
                              </a>
                            )}
                          </div>
                          <input
                            type="checkbox"
                            checked={Boolean(ex.completed)}
                            onChange={() => {}}
                            className="w-5 h-5 accent-[#39FF14]"
                          />
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={handleSaveWorkoutHistory}
                      className="w-full py-3.5 rounded-xl bg-og-neon text-black font-black text-sm"
                    >
                      Save Workout History
                    </button>
                  </div>
                )}

                {recentSessions.length > 0 && (
                  <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-2">
                    <h3 className="text-sm font-bold">Last 5 Sessions</h3>
                    {recentSessions.map(s => (
                      <div key={s.attendanceId} className="flex justify-between items-center text-xs py-2 border-b border-og-border last:border-0 gap-2">
                        <span className="font-semibold text-white shrink-0">{s.day}, {s.date}</span>
                        <span className="text-og-neon text-right truncate">
                          {s.groups.length > 0 ? s.groups.join(', ') : 'Checked in'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-2">
              <h3 className="text-sm font-bold">Attendance Log</h3>
              {stats.attendanceHistory.map((a: any) => (
                <div key={a.attendanceId} className="flex justify-between text-xs py-2 border-b border-og-border last:border-0">
                  <span>{a.date}</span>
                  <span className="text-og-neon font-semibold">{a.checkInTime} ({a.method})</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'WORKOUTS' && (
          <div className="space-y-4">
            {dietPlan && (
              <div className="bg-og-card border border-og-neon/40 rounded-2xl p-4 space-y-1">
                <h2 className="text-sm font-bold text-og-neon">Assigned Nutrition Target</h2>
                <p className="text-xs text-white">
                  Daily Calories: <strong>{dietPlan.caloriesTarget} kcal</strong> • Protein: <strong>{dietPlan.proteinGrams}g</strong>
                </p>
              </div>
            )}

            <MuscleBodyMap
              gender={profile.gender}
              selectedGroup={selectedLibGroup}
              onSelectGroup={setSelectedLibGroup}
            />

            <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-3">
              <h2 className="text-base font-bold">Warm-up Library</h2>
              {library.warmups.map(w => (
                <div key={w.warmupId} className="p-3 rounded-xl bg-og-charcoal border border-og-border">
                  <div className="flex justify-between">
                    <span className="text-xs font-bold text-og-neon">{w.muscleGroup} Warm-up</span>
                    <span className="text-[11px] text-og-muted">{w.repsOrDuration}</span>
                  </div>
                  <p className="text-sm font-bold mt-0.5">{w.name}</p>
                </div>
              ))}
            </div>

            <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Exercise Library ({filteredLibrary.length})</h2>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {['ALL', 'Chest', 'Back', 'Biceps', 'Triceps', 'Shoulders', 'Legs', 'Abs', 'Cardio'].map(grp => (
                  <button
                    key={grp}
                    onClick={() => setSelectedLibGroup(grp)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap ${
                      selectedLibGroup === grp ? 'bg-og-neon text-black' : 'bg-og-charcoal text-zinc-300'
                    }`}
                  >
                    {grp}
                  </button>
                ))}
              </div>
              {filteredLibrary.map(ex => (
                <div
                  key={ex.exerciseId}
                  onClick={() => setActiveExercise(ex)}
                  className="p-3 rounded-xl bg-og-charcoal border border-og-border space-y-1 cursor-pointer hover:border-og-neon/60 transition"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold">{ex.name}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-og-neon/10 text-og-neon">{ex.muscleGroup}</span>
                  </div>
                  <p className="text-xs text-og-muted">{ex.description}</p>
                  <p className="text-[11px] text-zinc-400">{ex.sets} sets × {ex.repsOrDuration} • Rest {ex.restSeconds}s</p>
                  <span className="inline-block text-[11px] font-bold text-og-neon underline pt-1">
                    View GIF & Steps →
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'PROGRESS' && (
          <div className="space-y-4">
            <form onSubmit={handleSaveProgress} className="bg-og-card border border-og-border rounded-2xl p-4 space-y-3">
              <h2 className="text-base font-bold">Log Body Progress</h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-og-muted mb-1">Current Weight (kg) *</label>
                  <input
                    required
                    type="number"
                    step="0.1"
                    value={weightInput}
                    onChange={e => setWeightInput(e.target.value)}
                    className="w-full bg-og-charcoal border border-og-border rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-og-muted mb-1">Waist (cm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={waistInput}
                    onChange={e => setWaistInput(e.target.value)}
                    className="w-full bg-og-charcoal border border-og-border rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-og-muted mb-1">Private Progress Photo (Optional)</label>
                <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-og-charcoal border border-dashed border-og-border text-xs text-og-muted cursor-pointer">
                  <Camera className="w-4 h-4 text-og-neon" />
                  <span>{photoBase64 ? 'Photo attached ✓' : 'Upload private progress photo'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoFile} className="hidden" />
                </label>
              </div>
              <button type="submit" className="w-full py-3 rounded-xl bg-og-neon text-black font-bold text-xs">
                Save Progress Entry
              </button>
            </form>

            {stats.progressHistory.length > 1 && (
              <div className="bg-og-card border border-og-border rounded-2xl p-4">
                <h3 className="text-sm font-bold mb-2">Weight Trend (kg)</h3>
                <div className="flex items-end gap-2 h-28 pt-4">
                  {stats.progressHistory.slice(-8).map((p: any) => (
                    <div key={p.progressId} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-[10px] text-og-neon font-bold">{p.weightKg}</span>
                      <div
                        style={{ height: `${Math.min(100, Math.max(20, (Number(p.weightKg) / 120) * 100))}%` }}
                        className="w-full bg-og-neon/70 rounded-t-md"
                      />
                      <span className="text-[9px] text-og-muted">{String(p.date).slice(5)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-2">
              <h3 className="text-sm font-bold">Progress History</h3>
              {stats.progressHistory.map((p: any) => (
                <div key={p.progressId} className="flex items-center justify-between text-xs py-2 border-b border-og-border last:border-0">
                  <div>
                    <p className="font-bold">{p.weightKg} kg {p.waistCm ? `• Waist ${p.waistCm} cm` : ''}</p>
                    <p className="text-og-muted">{p.date}</p>
                  </div>
                  {p.photoUrl && (
                    <button
                      onClick={() => handleViewPrivatePhoto(p.progressId)}
                      className="px-2.5 py-1 rounded-lg bg-og-charcoal border border-og-border text-og-neon text-[11px]"
                    >
                      View Private Photo
                    </button>
                  )}
                </div>
              ))}
              {viewedPhoto && (
                <div className="pt-3">
                  <img src={viewedPhoto} alt="Private progress" className="rounded-xl max-h-64 mx-auto" />
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'PAYMENTS' && (
          <div className="space-y-4">
            <div className="bg-og-card border border-og-border rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-xs text-og-muted">Current Plan</p>
                  <p className="text-lg font-black text-og-neon">{profile.preferredPlan} — ₹{profile.planPrice}/mo</p>
                </div>
                <StatusBadge status={profile.status} />
              </div>
              <p className="text-xs text-zinc-300">Valid Until: <strong>{profile.expiryDate || 'Pending'}</strong></p>

              <button
                onClick={handlePayOnline}
                className="w-full py-3.5 rounded-xl bg-og-neon text-black font-black text-sm hover:bg-og-neonHover"
              >
                Renew Membership Online (UPI / Card — ₹{profile.planPrice})
              </button>

              <div className="pt-3 border-t border-og-border space-y-2">
                <p className="text-xs font-bold">Monthly Autopay Mandate</p>
                <p className="text-[11px] text-og-muted">
                  Voluntarily authorize automatic ₹{profile.planPrice}/month billing via Razorpay Subscriptions. Cancel anytime.
                </p>
                {(profile.autopayStatus === 'CREATED' || profile.autopayStatus === 'ACTIVE') && profile.razorpaySubId ? (
                  <button
                    onClick={handleCancelAutopay}
                    className="w-full py-2.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-400 text-xs font-bold"
                  >
                    Cancel Autopay ({profile.razorpaySubId})
                  </button>
                ) : (
                  <button
                    onClick={handleEnableAutopay}
                    className="w-full py-2.5 rounded-xl bg-og-charcoal border border-og-neon/50 text-og-neon text-xs font-bold"
                  >
                    Authorize Monthly Autopay (₹{profile.planPrice}/mo)
                  </button>
                )}
              </div>
            </div>

            <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-2">
              <h3 className="text-sm font-bold">Payment Receipts</h3>
              {stats.paymentHistory.length === 0 ? (
                <p className="text-xs text-og-muted">No payments recorded yet.</p>
              ) : (
                stats.paymentHistory.map((pay: any) => (
                  <div key={pay.paymentId} className="p-3 rounded-xl bg-og-charcoal border border-og-border flex justify-between items-center text-xs">
                    <div>
                      <p className="font-bold text-white">₹{pay.amount} • {pay.method}</p>
                      <p className="text-og-muted">Receipt: {pay.receiptNo} • {pay.paymentDate}</p>
                    </div>
                    <span className="text-og-neon font-bold">{pay.status}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'PROFILE' && (
          <div className="bg-og-card border border-og-border rounded-2xl p-5 space-y-3 text-xs">
            <h2 className="text-base font-bold text-white">Member Profile</h2>
            <div className="grid grid-cols-2 gap-3">
              <div><span className="text-og-muted block">Member ID</span><strong>{profile.memberId}</strong></div>
              <div><span className="text-og-muted block">Mobile</span><strong>{profile.mobile}</strong></div>
              <div><span className="text-og-muted block">Gender / Age</span><strong>{profile.gender} • {profile.age} yrs</strong></div>
              <div><span className="text-og-muted block">Height</span><strong>{profile.heightCm || '--'} cm</strong></div>
              <div><span className="text-og-muted block">Goal</span><strong>{profile.fitnessGoal}</strong></div>
              <div><span className="text-og-muted block">Emergency</span><strong>{profile.emergencyContact}</strong></div>
            </div>
          </div>
        )}

        <ExerciseDetailModal
          exercise={activeExercise}
          onClose={() => setActiveExercise(null)}
        />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-og-charcoal border-t border-og-border px-2 py-2 flex justify-around z-30">
        {[
          { id: 'HOME', icon: Home, label: 'Home' },
          { id: 'ATTENDANCE', icon: QrCode, label: 'Scan QR' },
          { id: 'WORKOUTS', icon: Dumbbell, label: 'Workouts' },
          { id: 'PROGRESS', icon: TrendingUp, label: 'Progress' },
          { id: 'PAYMENTS', icon: CreditCard, label: 'Payments' },
          { id: 'PROFILE', icon: User, label: 'Profile' }
        ].map(item => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as any)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-bold ${
                active ? 'text-og-neon' : 'text-og-muted hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
};