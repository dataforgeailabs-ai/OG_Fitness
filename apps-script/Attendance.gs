const AttendanceService = {
  markByQR(session, payload) {
    const member = DB.findOne('Members', m => m.memberId === session.userId);
    if (!member) throw new Error('Member record not found.');

    const effStatus = MembershipService.computeEffectiveStatus(member);
    if (effStatus === 'EXPIRED') {
      throw new Error('YOUR MEMBERSHIP HAS EXPIRED. Renew your membership to check in.');
    }
    if (effStatus !== 'ACTIVE' && effStatus !== 'EXPIRING_SOON') {
      throw new Error(`Check-in denied. Account status: ${effStatus}`);
    }

    QRService.verifyToken(payload.qrPayload);

    const today = DB.todayDate();
    const existing = DB.findOne('Attendance', a => a.memberId === member.memberId && String(a.date) === today);
    if (existing) {
      throw new Error('Attendance already marked for today!');
    }

    const attendanceId = DB.generateId('ATT');
    const record = DB.insert('Attendance', {
      attendanceId,
      memberId: member.memberId,
      memberName: member.fullName,
      date: today,
      checkInTime: DB.nowTime(),
      status: 'PRESENT',
      workoutSessionId: '',
      method: 'QR_SCAN',
      recordedBy: member.memberId
    });

    DB.audit(member.memberId, 'MEMBER', 'ATTENDANCE_QR_MARKED', attendanceId, { date: today });
    return {
      message: 'Attendance marked successfully!',
      attendance: record
    };
  },

  markManualAdmin(session, payload) {
    const { memberId, date, allowDuplicate } = payload;
    const member = DB.findOne('Members', m => m.memberId === memberId);
    if (!member) throw new Error('Member not found.');

    const targetDate = date || DB.todayDate();
    if (!allowDuplicate) {
      const existing = DB.findOne('Attendance', a => a.memberId === memberId && String(a.date) === targetDate);
      if (existing) throw new Error('Member already checked in on this date.');
    }

    const attendanceId = DB.generateId('ATT');
    const record = DB.insert('Attendance', {
      attendanceId,
      memberId: member.memberId,
      memberName: member.fullName,
      date: targetDate,
      checkInTime: DB.nowTime(),
      status: 'PRESENT',
      workoutSessionId: '',
      method: 'ADMIN_MANUAL',
      recordedBy: session.userId
    });

    DB.audit(session.userId, 'ADMIN', 'ATTENDANCE_MANUAL', attendanceId, { memberId, targetDate });
    return record;
  },

  listAll(filterDate) {
    const rows = DB.findAll('Attendance');
    if (filterDate) return rows.filter(r => String(r.date) === filterDate).reverse();
    return rows.slice(-100).reverse();
  }
};
