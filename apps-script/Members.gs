const MemberService = {
  registerPublic(payload) {
    const fullName = String(payload.fullName || '').trim();
    const mobile = AuthService.normalizeMobile(payload.mobile);
    const gender = String(payload.gender || '').trim();
    const age = Number(payload.age);
    const heightCm = Number(payload.heightCm);
    const currentWeightKg = Number(payload.currentWeightKg);
    const targetWeightKg = Number(payload.targetWeightKg);
    const fitnessGoal = String(payload.fitnessGoal || '').trim();
    const emergencyContact = AuthService.normalizeMobile(payload.emergencyContact);
    const preferredPlan = String(payload.preferredPlan || 'GENTS').trim();

    if (fullName.length < 2) throw new Error('Full name is required.');
    if (!/^\d{10}$/.test(mobile)) throw new Error('Valid 10-digit mobile number is required.');
    if (!['Male', 'Female', 'Other'].includes(gender)) throw new Error('Select a valid gender.');
    if (!age || age < 12 || age > 90) throw new Error('Enter a valid age (12–90).');
    if (!fitnessGoal) throw new Error('Select a fitness goal.');
    if (!/^\d{10}$/.test(emergencyContact)) throw new Error('Valid 10-digit emergency contact is required.');

    const existing = DB.findOne('Members', m => AuthService.normalizeMobile(m.mobile) === mobile);
    if (existing) {
      throw new Error(
        existing.status === 'PENDING'
          ? 'Your registration is already submitted and waiting for admin approval.'
          : 'This mobile number is already registered. Please log in.'
      );
    }

    const now = DB.nowISO();
    const memberId = DB.generateId('OGM');
    DB.insert('Members', {
      memberId, fullName, mobile, gender, age,
      heightCm: heightCm || '',
      currentWeightKg: currentWeightKg || '',
      targetWeightKg: targetWeightKg || '',
      fitnessGoal, emergencyContact, preferredPlan,
      status: 'PENDING', pinHash: '', failedAttempts: 0, lockedUntil: '',
      joiningDate: '', expiryDate: '', photoUrl: '', createdAt: now, updatedAt: now
    });

    DB.audit(memberId, 'PUBLIC', 'MEMBER_REGISTERED', memberId, { fullName, mobile });
    return {
      memberId,
      message: 'Your registration has been submitted successfully. Please wait for administrator approval.'
    };
  },

  listAll(filterStatus) {
    const members = DB.findAll('Members').map(m => {
      const { pinHash, _rowIndex, ...safe } = m;
      safe.effectiveStatus = MembershipService.computeEffectiveStatus(m);
      return safe;
    });
    if (filterStatus && filterStatus !== 'ALL') {
      return members.filter(m => m.status === filterStatus || m.effectiveStatus === filterStatus);
    }
    return members.reverse();
  },

  updateMemberAdmin(session, payload) {
    const { memberId, ...fields } = payload;
    if (!memberId) throw new Error('memberId is required.');
    const allowed = ['fullName', 'mobile', 'gender', 'age', 'heightCm', 'currentWeightKg', 'targetWeightKg', 'fitnessGoal', 'emergencyContact', 'preferredPlan', 'status', 'joiningDate', 'expiryDate'];
    const updates = { updatedAt: DB.nowISO() };
    allowed.forEach(k => {
      if (fields[k] !== undefined) updates[k] = fields[k];
    });
    const updated = DB.updateById('Members', 'memberId', memberId, updates);
    DB.audit(session.userId, 'ADMIN', 'MEMBER_UPDATED', memberId, updates);
    const { pinHash, ...safe } = updated;
    return safe;
  },

  approveMember(session, payload) {
    const { memberId, planName, joiningDate, expiryDate, initialPin, paymentReceived, paymentMethod } = payload;
    if (!memberId) throw new Error('memberId is required.');
    if (!/^\d{4,6}$/.test(String(initialPin || ''))) throw new Error('Initial PIN must be 4 to 6 digits.');
    if (!joiningDate || !expiryDate) throw new Error('Joining and expiry dates are required.');

    const member = DB.findOne('Members', m => m.memberId === memberId);
    if (!member) throw new Error('Member not found.');
    if (member.status === 'ACTIVE') throw new Error('Member is already approved and active.');

    const plan = DB.findOne('MembershipPlans', p => p.name === planName) || CONFIG.DEFAULT_PLANS[0];
    const now = DB.nowISO();

    const updated = DB.updateById('Members', 'memberId', memberId, {
      preferredPlan: plan.name,
      status: 'ACTIVE',
      pinHash: AuthService.hashSecret(String(initialPin)),
      failedAttempts: 0,
      lockedUntil: '',
      joiningDate,
      expiryDate,
      updatedAt: now
    });

    const membershipId = DB.generateId('MEM');
    DB.insert('Memberships', {
      membershipId,
      memberId,
      planId: plan.planId,
      planName: plan.name,
      startDate: joiningDate,
      expiryDate,
      monthlyFee: plan.price,
      paymentStatus: paymentReceived ? 'PAID' : 'PENDING',
      subscriptionStatus: 'ACTIVE',
      razorpaySubId: '',
      updatedAt: now
    });

    if (paymentReceived) {
      PaymentService.recordCashPayment(session, {
        memberId,
        amount: plan.price,
        paymentDate: DB.todayDate(),
        expiryDate,
        membershipId,
        method: paymentMethod || 'CASH'
      });
    }

    DB.audit(session.userId, 'ADMIN', 'MEMBER_APPROVED', memberId, { plan: plan.name, expiryDate });
    const { pinHash, ...safe } = updated;
    return safe;
  },

  rejectMember(session, payload) {
    const { memberId } = payload;
    DB.updateById('Members', 'memberId', memberId, { status: 'REJECTED', updatedAt: DB.nowISO() });
    DB.audit(session.userId, 'ADMIN', 'MEMBER_REJECTED', memberId, {});
    return { memberId, status: 'REJECTED' };
  },

  resetMemberPin(session, payload) {
    const { memberId, newPin } = payload;
    if (!/^\d{4,6}$/.test(String(newPin || ''))) throw new Error('PIN must be 4 to 6 digits.');
    DB.updateById('Members', 'memberId', memberId, {
      pinHash: AuthService.hashSecret(String(newPin)),
      failedAttempts: 0,
      lockedUntil: '',
      updatedAt: DB.nowISO()
    });
    DB.audit(session.userId, 'ADMIN', 'PIN_RESET', memberId, {});
    return { memberId, reset: true };
  },

  getMyDashboard(session) {
    const member = DB.findOne('Members', m => m.memberId === session.userId);
    if (!member) throw new Error('Member not found.');

    const effectiveStatus = MembershipService.computeEffectiveStatus(member);
    const attendance = DB.findAll('Attendance').filter(a => a.memberId === member.memberId);
    const payments = DB.findAll('Payments').filter(p => p.memberId === member.memberId);
    const assignments = DB.findAll('WorkoutAssignments').filter(w => w.memberId === member.memberId);
    const diets = DB.findAll('DietPlans').filter(d => d.memberId === member.memberId);
    const progress = DB.findAll('MemberProgress').filter(p => p.memberId === member.memberId);
    const sessions = DB.findAll('WorkoutSessions').filter(s => s.memberId === member.memberId);
    const memberships = DB.findAll('Memberships').filter(m => m.memberId === member.memberId);
    const activeMembership = memberships[memberships.length - 1] || null;

    const todayDay = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'EEEE').toUpperCase();
    const todayWorkout = assignments.find(w => String(w.dayOfWeek).toUpperCase() === todayDay) || assignments[0] || null;

    let daysRemaining = null;
    if (member.expiryDate) {
      daysRemaining = Math.ceil((new Date(member.expiryDate).getTime() - new Date(DB.todayDate()).getTime()) / 86400000);
    }

    const plans = MembershipService.getPlans();
    const memberPlan = plans.find(p => p.name === member.preferredPlan) || plans[0];

    return {
      profile: {
        memberId: member.memberId,
        fullName: member.fullName,
        mobile: member.mobile,
        gender: member.gender,
        age: member.age,
        heightCm: member.heightCm,
        currentWeightKg: member.currentWeightKg,
        targetWeightKg: member.targetWeightKg,
        fitnessGoal: member.fitnessGoal,
        emergencyContact: member.emergencyContact,
        preferredPlan: member.preferredPlan,
        planPrice: memberPlan ? memberPlan.price : 599,
        joiningDate: member.joiningDate,
        expiryDate: member.expiryDate,
        status: effectiveStatus,
        daysRemaining,
        autopayStatus: activeMembership ? activeMembership.subscriptionStatus : 'NONE',
        razorpaySubId: activeMembership ? activeMembership.razorpaySubId : ''
      },
      stats: {
        totalAttendance: attendance.length,
        attendanceHistory: attendance.slice(-30).reverse(),
        paymentHistory: payments.slice(-20).reverse(),
        workoutHistory: sessions.slice(-20).reverse(),
        progressHistory: progress.slice(-20)
      },
      todayWorkout,
      allAssignments: assignments,
      dietPlan: diets[diets.length - 1] || null
    };
  },

  logProgress(session, payload) {
    const member = DB.findOne('Members', m => m.memberId === session.userId);
    if (!member) throw new Error('Member not found.');
    const weightKg = Number(payload.weightKg);
    if (!weightKg || weightKg < 25 || weightKg > 300) throw new Error('Enter a valid weight in kg.');

    let photoUrl = '';
    if (payload.photoBase64 && payload.photoMimeType) {
      const folder = DB.getPrivateDriveFolder();
      const bytes = Utilities.base64Decode(payload.photoBase64);
      const blob = Utilities.newBlob(bytes, payload.photoMimeType, `${member.memberId}_${DB.todayDate()}.jpg`);
      const file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      photoUrl = file.getId();
    }

    const record = DB.insert('MemberProgress', {
      progressId: DB.generateId('PRG'),
      memberId: member.memberId,
      date: DB.todayDate(),
      weightKg,
      waistCm: payload.waistCm ? Number(payload.waistCm) : '',
      photoUrl,
      notes: String(payload.notes || '')
    });

    DB.updateById('Members', 'memberId', member.memberId, {
      currentWeightKg: weightKg,
      updatedAt: DB.nowISO()
    });

    return record;
  },

  getProgressPhoto(session, payload) {
    const entry = DB.findOne('MemberProgress', p => p.progressId === payload.progressId);
    if (!entry || !entry.photoUrl) throw new Error('Photo not found.');
    if (session.role !== 'ADMIN' && entry.memberId !== session.userId) {
      throw new Error('FORBIDDEN: Cannot access another member’s private progress photo.');
    }
    const file = DriveApp.getFileById(entry.photoUrl);
    const blob = file.getBlob();
    return {
      mimeType: blob.getContentType(),
      base64: Utilities.base64Encode(blob.getBytes())
    };
  }
};
