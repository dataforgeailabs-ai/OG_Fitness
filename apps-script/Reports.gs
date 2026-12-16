const ReportService = {
  getAdminOverview() {
    const members = DB.findAll('Members');
    const attendance = DB.findAll('Attendance');
    const payments = DB.findAll('Payments');
    const today = DB.todayDate();
    const currentMonth = today.slice(0, 7);

    let activeCount = 0;
    let expiredCount = 0;
    let pendingCount = 0;
    const upcomingExpiries = [];

    members.forEach(m => {
      const eff = MembershipService.computeEffectiveStatus(m);
      if (m.status === 'PENDING') pendingCount++;
      else if (eff === 'EXPIRED') expiredCount++;
      else if (eff === 'ACTIVE' || eff === 'EXPIRING_SOON') {
        activeCount++;
        if (eff === 'EXPIRING_SOON') {
          upcomingExpiries.push({
            memberId: m.memberId,
            fullName: m.fullName,
            mobile: m.mobile,
            expiryDate: m.expiryDate,
            preferredPlan: m.preferredPlan
          });
        }
      }
    });

    const todayAttendance = attendance.filter(a => String(a.date).startsWith(today)).length;
    const monthPayments = payments.filter(
      p => String(p.paymentDate).startsWith(currentMonth) && p.status === 'VERIFIED'
    );

    const monthlyCollections = monthPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const cashCollections = monthPayments
      .filter(p => p.method === 'CASH')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const onlineCollections = monthPayments
      .filter(p => p.method !== 'CASH')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const monthlySeries = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const ym = Utilities.formatDate(d, 'Asia/Kolkata', 'yyyy-MM');
      const rev = payments
        .filter(p => String(p.paymentDate).startsWith(ym) && p.status === 'VERIFIED')
        .reduce((s, p) => s + Number(p.amount || 0), 0);
      const att = attendance.filter(a => String(a.date).startsWith(ym)).length;
      monthlySeries.push({ month: ym, revenue: rev, attendance: att });
    }

    return {
      kpis: {
        totalMembers: members.filter(m => m.status !== 'REJECTED').length,
        activeMembers: activeCount,
        expiredMemberships: expiredCount,
        pendingRegistrations: pendingCount,
        todayAttendance,
        monthlyCollections,
        cashCollections,
        onlineCollections
      },
      upcomingExpiries,
      monthlySeries
    };
  }
};
