export type UserRole = 'MEMBER' | 'ADMIN';
export type AccountStatus = 'PENDING' | 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'REJECTED' | 'SUSPENDED';

export interface MemberProfile {
  memberId: string;
  fullName: string;
  mobile: string;
  gender?: string;
  age?: number;
  heightCm?: number;
  currentWeightKg?: number;
  targetWeightKg?: number;
  fitnessGoal: string;
  emergencyContact?: string;
  preferredPlan: string;
  planPrice?: number;
  joiningDate?: string;
  expiryDate?: string;
  status: AccountStatus;
  effectiveStatus?: AccountStatus;
  daysRemaining?: number | null;
  autopayStatus?: string;
  razorpaySubId?: string;
}

export interface MembershipPlan {
  planId: string;
  name: string;
  durationDays: number;
  price: number;
  genderTarget: string;
  active: string;
}

export interface ExerciseItem {
  exerciseId?: string;
  warmupId?: string;
  name: string;
  muscleGroup: string;
  description: string;
  equipment: string;
  sets: number;
  repsOrDuration: string;
  restSeconds: number;
  difficulty: string;
  imageUrl?: string;
  videoUrl?: string;
  active?: string;
  completed?: boolean;
}

export interface PaymentRecord {
  paymentId: string;
  receiptNo: string;
  memberId: string;
  memberName: string;
  amount: number;
  paymentDate: string;
  method: string;
  gatewayPaymentId?: string;
  status: string;
  recordedBy: string;
}

export interface AttendanceRecord {
  attendanceId: string;
  memberId: string;
  memberName: string;
  date: string;
  checkInTime: string;
  status: string;
  workoutSessionId?: string;
  method: string;
}

export interface AdminOverviewData {
  kpis: {
    totalMembers: number;
    activeMembers: number;
    expiredMemberships: number;
    pendingRegistrations: number;
    todayAttendance: number;
    monthlyCollections: number;
    cashCollections: number;
    onlineCollections: number;
  };
  upcomingExpiries: Array<{
    memberId: string;
    fullName: string;
    mobile: string;
    expiryDate: string;
    preferredPlan: string;
  }>;
  monthlySeries: Array<{
    month: string;
    revenue: number;
    attendance: number;
  }>;
}
