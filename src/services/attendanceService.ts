import { apiRequest } from './api';
import { AttendanceRecord } from '../types';

export const attendanceService = {
  markByQR(qrPayload: string) {
    return apiRequest<{ message: string; attendance: AttendanceRecord }>('member.attendance.qr', { qrPayload });
  },
  getStaticGymQR() {
    return apiRequest<{ tokenId: string; qrPayload: string; expiresAt: string; ttlSeconds: number }>('admin.qr.generate');
  },
  rotateStaticGymQR() {
    return apiRequest<{ tokenId: string; qrPayload: string; expiresAt: string; ttlSeconds: number }>('admin.qr.rotate');
  },
  listAdminAttendance(date = '') {
    return apiRequest<AttendanceRecord[]>('admin.attendance.list', { date });
  },
  markManualAttendance(memberId: string, date = '', allowDuplicate = false) {
    return apiRequest<AttendanceRecord>('admin.attendance.manual', { memberId, date, allowDuplicate });
  }
};
