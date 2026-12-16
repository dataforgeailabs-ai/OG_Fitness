const AuthService = {
  normalizeMobile(mobile) {
    const digits = String(mobile || '').replace(/\D/g, '');
    return digits.length > 10 ? digits.slice(-10) : digits;
  },

  hashSecret(rawSecret, existingSalt) {
    const salt = existingSalt || Utilities.getUuid().replace(/-/g, '').slice(0, 16);
    let digest = `${salt}:${rawSecret}`;
    for (let i = 0; i < 100; i++) {
      const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, digest);
      digest = bytes.map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join('');
    }
    return `${salt}:${digest}`;
  },

  verifySecret(rawSecret, storedHash) {
    if (!storedHash || !String(storedHash).includes(':')) return false;
    const salt = String(storedHash).split(':')[0];
    return this.hashSecret(String(rawSecret), salt) === String(storedHash);
  },

  createSession(userId, role, profile) {
    const token = Utilities.getUuid() + '-' + Utilities.getUuid();
    CacheService.getScriptCache().put(
      `SESSION_${token}`,
      JSON.stringify({ userId, role, profile, createdAt: Date.now() }),
      CONFIG.SESSION_TTL_SECONDS
    );
    return token;
  },

  validateSession(token, requiredRole) {
    if (!token) throw new Error('UNAUTHORIZED: Missing session token.');
    const raw = CacheService.getScriptCache().get(`SESSION_${token}`);
    if (!raw) throw new Error('UNAUTHORIZED: Session expired. Please log in again.');
    const session = JSON.parse(raw);
    if (requiredRole && session.role !== requiredRole) {
      throw new Error('FORBIDDEN: Access denied.');
    }
    return session;
  },

  revokeSession(token) {
    if (token) CacheService.getScriptCache().remove(`SESSION_${token}`);
    return { loggedOut: true };
  },

  memberLogin(payload) {
    const mobile = this.normalizeMobile(payload.mobile);
    const pin = String(payload.pin || '').trim();

    if (!/^\d{10}$/.test(mobile)) throw new Error('Enter a valid 10-digit mobile number.');
    if (!/^\d{4,6}$/.test(pin)) throw new Error('Enter your 4 to 6 digit numeric PIN.');

    const member = DB.findOne('Members', m => this.normalizeMobile(m.mobile) === mobile);
    if (!member) {
      DB.audit(mobile, 'ANON', 'LOGIN_UNKNOWN_MOBILE', mobile, {});
      throw new Error('Mobile number not found. Please register and wait for administrator approval.');
    }
    if (member.status === 'PENDING') {
      throw new Error('Your registration is pending administrator approval.');
    }
    if (member.status === 'REJECTED' || member.status === 'SUSPENDED') {
      throw new Error(`Account is ${member.status.toLowerCase()}. Contact OG Fitness Lab.`);
    }
    if (member.lockedUntil && new Date(member.lockedUntil).getTime() > Date.now()) {
      throw new Error('Account temporarily locked due to repeated wrong PIN attempts. Try in 15 minutes.');
    }

    if (!this.verifySecret(pin, member.pinHash)) {
      const attempts = Number(member.failedAttempts || 0) + 1;
      const updates = { failedAttempts: attempts, updatedAt: DB.nowISO() };
      if (attempts >= CONFIG.MAX_LOGIN_ATTEMPTS) {
        updates.lockedUntil = new Date(Date.now() + CONFIG.LOCKOUT_MINUTES * 60000).toISOString();
      }
      DB.updateById('Members', 'memberId', member.memberId, updates);
      DB.audit(member.memberId, 'MEMBER', 'LOGIN_WRONG_PIN', member.memberId, { attempts });
      throw new Error(
        attempts >= CONFIG.MAX_LOGIN_ATTEMPTS
          ? 'Account locked for 15 minutes due to 5 wrong PIN attempts.'
          : `Incorrect PIN. ${CONFIG.MAX_LOGIN_ATTEMPTS - attempts} attempts left.`
      );
    }

    DB.updateById('Members', 'memberId', member.memberId, {
      failedAttempts: 0,
      lockedUntil: '',
      updatedAt: DB.nowISO()
    });

    const effectiveStatus = MembershipService.computeEffectiveStatus(member);
    const safeProfile = {
      memberId: member.memberId,
      fullName: member.fullName,
      mobile: member.mobile,
      gender: member.gender,
      fitnessGoal: member.fitnessGoal,
      currentWeightKg: member.currentWeightKg,
      targetWeightKg: member.targetWeightKg,
      preferredPlan: member.preferredPlan,
      joiningDate: member.joiningDate,
      expiryDate: member.expiryDate,
      status: effectiveStatus
    };

    const token = this.createSession(member.memberId, 'MEMBER', safeProfile);
    DB.audit(member.memberId, 'MEMBER', 'LOGIN_SUCCESS', member.memberId, {});
    return { token, role: 'MEMBER', user: safeProfile };
  },

  adminLogin(payload) {
    const mobile = this.normalizeMobile(payload.mobile);
    const password = String(payload.password || '');
    const admin = DB.findOne('Admins', a => this.normalizeMobile(a.mobile) === mobile && String(a.active) === 'true');
    if (!admin || !this.verifySecret(password, admin.passwordHash)) {
      DB.audit(mobile, 'ANON', 'ADMIN_LOGIN_FAILED', mobile, {});
      throw new Error('Invalid administrator credentials.');
    }
    const safeAdmin = { adminId: admin.adminId, name: admin.name, mobile: admin.mobile, role: 'ADMIN' };
    const token = this.createSession(admin.adminId, 'ADMIN', safeAdmin);
    DB.audit(admin.adminId, 'ADMIN', 'ADMIN_LOGIN_SUCCESS', admin.adminId, {});
    return { token, role: 'ADMIN', user: safeAdmin };
  }
};
