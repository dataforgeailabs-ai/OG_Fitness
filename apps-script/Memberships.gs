const MembershipService = {
  computeEffectiveStatus(member) {
    if (!member) return 'UNKNOWN';
    if (member.status !== 'ACTIVE') return member.status;
    if (!member.expiryDate) return 'ACTIVE';
    const today = new Date(DB.todayDate()).getTime();
    const expiry = new Date(member.expiryDate).getTime();
    const daysLeft = Math.ceil((expiry - today) / 86400000);
    if (daysLeft < 0) return 'EXPIRED';
    if (daysLeft <= 5) return 'EXPIRING_SOON';
    return 'ACTIVE';
  },

  getPlans() {
    const plans = DB.findAll('MembershipPlans');
    return plans.length ? plans : CONFIG.DEFAULT_PLANS;
  },

  updatePlan(session, payload) {
    const { planId, price, durationDays } = payload;
    const updated = DB.updateById('MembershipPlans', 'planId', planId, {
      price: Number(price),
      durationDays: Number(durationDays || 30),
      updatedAt: DB.nowISO()
    });
    DB.audit(session.userId, 'ADMIN', 'PLAN_UPDATED', planId, { price });
    return updated;
  },

  extendMembership(session, payload) {
    const { memberId, newExpiryDate } = payload;
    if (!memberId || !newExpiryDate) throw new Error('memberId and newExpiryDate are required.');
    const updated = DB.updateById('Members', 'memberId', memberId, {
      status: 'ACTIVE',
      expiryDate: newExpiryDate,
      updatedAt: DB.nowISO()
    });
    DB.audit(session.userId, 'ADMIN', 'MEMBERSHIP_EXTENDED', memberId, { newExpiryDate });
    const { pinHash, ...safe } = updated;
    return safe;
  }
};
