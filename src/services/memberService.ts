import { apiRequest } from './api';
import { AdminOverviewData, MemberProfile, MembershipPlan } from '../types';

export const memberService = {
  register(data: Record<string, unknown>) {
    return apiRequest<{ memberId: string; message: string }>('member.register', data);
  },
  getPlans() {
    return apiRequest<MembershipPlan[]>('plans.list');
  },
  getMemberDashboard() {
    return apiRequest<any>('member.dashboard');
  },
  logProgress(payload: { weightKg: number; waistCm?: number; notes?: string; photoBase64?: string; photoMimeType?: string }) {
    return apiRequest('member.progress.log', payload);
  },
  getProgressPhoto(progressId: string) {
    return apiRequest<{ mimeType: string; base64: string }>('member.progress.photo', { progressId });
  },
  getAdminOverview() {
    return apiRequest<AdminOverviewData>('admin.overview');
  },
  listMembers(status = 'ALL') {
    return apiRequest<MemberProfile[]>('admin.members.list', { status });
  },
  updateMember(payload: Record<string, unknown>) {
    return apiRequest<MemberProfile>('admin.members.update', payload);
  },
  approveMember(payload: Record<string, unknown>) {
    return apiRequest<MemberProfile>('admin.members.approve', payload);
  },
  rejectMember(memberId: string) {
    return apiRequest('admin.members.reject', { memberId });
  },
  resetMemberPin(memberId: string, newPin: string) {
    return apiRequest('admin.members.resetPin', { memberId, newPin });
  },
  extendMembership(memberId: string, newExpiryDate: string) {
    return apiRequest('admin.members.extend', { memberId, newExpiryDate });
  },
  updatePlan(planId: string, price: number, durationDays: number) {
    return apiRequest('admin.plans.update', { planId, price, durationDays });
  },
  listNotifications() {
    return apiRequest<any[]>('admin.notifications.list');
  },
  runRemindersNow() {
    return apiRequest('admin.notifications.runNow');
  }
};
