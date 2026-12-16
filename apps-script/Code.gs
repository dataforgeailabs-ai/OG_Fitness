function doGet(e) {
  return jsonResponse_({
    success: true,
    message: 'OG FITNESS LAB API v1.1 Online',
    data: { serverTime: DB.nowISO() }
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error('Empty request body.');
    }
    const raw = e.postData.contents;
    const body = JSON.parse(raw);

    if (body.event && body.payload && !body.action) {
      const sig = (e.parameter && e.parameter['x-razorpay-signature']) || '';
      return jsonResponse_({
        success: true,
        message: 'Webhook processed',
        data: PaymentService.handleRazorpayWebhook(raw, sig)
      });
    }

    const action = body.action;
    const token = body.token || '';
    const payload = body.payload || {};
    let result;

    switch (action) {
      // --- PUBLIC ---
      case 'member.register':
        result = MemberService.registerPublic(payload);
        break;
      case 'auth.memberLogin':
        result = AuthService.memberLogin(payload);
        break;
      case 'auth.adminLogin':
        result = AuthService.adminLogin(payload);
        break;
      case 'auth.logout':
        result = AuthService.revokeSession(token);
        break;
      case 'plans.list':
        result = MembershipService.getPlans();
        break;

      // --- MEMBER ---
      case 'member.dashboard': {
        const session = AuthService.validateSession(token, 'MEMBER');
        result = MemberService.getMyDashboard(session);
        break;
      }
      case 'member.attendance.qr': {
        const session = AuthService.validateSession(token, 'MEMBER');
        result = AttendanceService.markByQR(session, payload);
        break;
      }
      case 'member.workouts.library': {
        AuthService.validateSession(token);
        result = WorkoutService.getLibrary();
        break;
      }
      case 'member.workouts.saveSession': {
        const session = AuthService.validateSession(token, 'MEMBER');
        result = WorkoutService.saveMemberSession(session, payload);
        break;
      }
      case 'member.progress.log': {
        const session = AuthService.validateSession(token, 'MEMBER');
        result = MemberService.logProgress(session, payload);
        break;
      }
      case 'member.progress.photo': {
        const session = AuthService.validateSession(token);
        result = MemberService.getProgressPhoto(session, payload);
        break;
      }
      case 'member.payments.createOrder': {
        const session = AuthService.validateSession(token, 'MEMBER');
        result = PaymentService.createRazorpayOrder(session);
        break;
      }
      case 'member.payments.verify': {
        const session = AuthService.validateSession(token, 'MEMBER');
        result = PaymentService.verifyRazorpayPayment(session, payload);
        break;
      }
      case 'member.payments.createAutopay': {
        const session = AuthService.validateSession(token, 'MEMBER');
        result = PaymentService.createAutopaySubscription(session);
        break;
      }
      case 'member.payments.cancelAutopay': {
        const session = AuthService.validateSession(token, 'MEMBER');
        result = PaymentService.cancelAutopay(session, payload);
        break;
      }

      // --- ADMIN ---
      case 'admin.overview': {
        AuthService.validateSession(token, 'ADMIN');
        result = ReportService.getAdminOverview();
        break;
      }
      case 'admin.members.list': {
        AuthService.validateSession(token, 'ADMIN');
        result = MemberService.listAll(payload.status);
        break;
      }
      case 'admin.members.update': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = MemberService.updateMemberAdmin(session, payload);
        break;
      }
      case 'admin.members.approve': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = MemberService.approveMember(session, payload);
        break;
      }
      case 'admin.members.reject': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = MemberService.rejectMember(session, payload);
        break;
      }
      case 'admin.members.resetPin': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = MemberService.resetMemberPin(session, payload);
        break;
      }
      case 'admin.members.extend': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = MembershipService.extendMembership(session, payload);
        break;
      }
      case 'admin.plans.update': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = MembershipService.updatePlan(session, payload);
        break;
      }
      case 'admin.qr.generate': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = QRService.getOrCreateStaticQR(session);
        break;
      }
      case 'admin.qr.rotate': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = QRService.rotateStaticQR(session);
        break;
      }
      case 'admin.attendance.list': {
        AuthService.validateSession(token, 'ADMIN');
        result = AttendanceService.listAll(payload.date);
        break;
      }
      case 'admin.attendance.manual': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = AttendanceService.markManualAdmin(session, payload);
        break;
      }
      case 'admin.workouts.library': {
        AuthService.validateSession(token, 'ADMIN');
        result = WorkoutService.getLibrary();
        break;
      }
      case 'admin.workouts.save': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = WorkoutService.saveExercise(session, payload);
        break;
      }
      case 'admin.workouts.delete': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = WorkoutService.deleteExercise(session, payload);
        break;
      }
      case 'admin.workouts.assign': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = WorkoutService.assignWorkout(session, payload);
        break;
      }
      case 'admin.diet.assign': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = WorkoutService.assignDietPlan(session, payload);
        break;
      }
      case 'admin.payments.list': {
        AuthService.validateSession(token, 'ADMIN');
        result = PaymentService.listAll();
        break;
      }
      case 'admin.payments.recordCash': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = PaymentService.recordCashPayment(session, payload);
        break;
      }
      case 'admin.payments.update': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = PaymentService.updatePayment(session, payload);
        break;
      }
      case 'admin.payments.delete': {
        const session = AuthService.validateSession(token, 'ADMIN');
        result = PaymentService.deletePayment(session, payload);
        break;
      }
      case 'admin.notifications.list': {
        AuthService.validateSession(token, 'ADMIN');
        result = NotificationService.listHistory();
        break;
      }
      case 'admin.notifications.runNow': {
        AuthService.validateSession(token, 'ADMIN');
        result = NotificationService.runDailyExpiryReminders();
        break;
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return jsonResponse_({ success: true, message: 'OK', data: result });
  } catch (err) {
    return jsonResponse_({
      success: false,
      message: err.message || 'Server error',
      data: null
    });
  }
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * RUN ONCE MANUALLY IN APPS SCRIPT EDITOR:
 * Creates all 17 tabs, seeds Gents (₹599) & Ladies (₹499) plans, batch-seeds all 78 exercises + warm-ups,
 * generates permanent static gym QR code, creates Admin account, and sets daily 9 AM reminder trigger.
 */
function setupDatabase() {
  Object.keys(CONFIG.SHEETS).forEach(sheetName => DB.getSheet(sheetName));

  if (DB.findAll('MembershipPlans').length === 0) {
    CONFIG.DEFAULT_PLANS.forEach(plan => DB.insert('MembershipPlans', { ...plan, updatedAt: DB.nowISO() }));
  }

  WorkoutService.seedStarterLibrary(false);
  QRService.getOrCreateStaticQR(null);

  if (DB.findAll('Admins').length === 0) {
    const adminMobile = getSecretProp_('INITIAL_ADMIN_MOBILE', '9746356335');
    const adminPass = getSecretProp_('INITIAL_ADMIN_PASSWORD', 'OgAdmin@2026');
    DB.insert('Admins', {
      adminId: DB.generateId('ADM'),
      name: 'OG Fitness Owner',
      mobile: adminMobile,
      email: '',
      passwordHash: AuthService.hashSecret(adminPass),
      role: 'OWNER',
      active: 'true',
      createdAt: DB.nowISO()
    });
  }

  const triggers = ScriptApp.getProjectTriggers();
  if (!triggers.some(t => t.getHandlerFunction() === 'dailyReminderTrigger')) {
    ScriptApp.newTrigger('dailyReminderTrigger').timeBased().everyDays(1).atHour(9).create();
  }
}

/**
 * RUN THIS ONCE IF YOUR WorkoutLibrary ONLY HAD CHEST/BACK/BICEPS:
 * Replaces WorkoutLibrary & WarmupLibrary with all 78 exercises across all 8 muscle groups in < 1 second.
 */
function reseedFullWorkoutLibrary() {
  WorkoutService.seedStarterLibrary(true);
}

function dailyReminderTrigger() {
  NotificationService.runDailyExpiryReminders();
}
