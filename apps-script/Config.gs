const CONFIG = {
  APP_NAME: 'OG FITNESS LAB',
  SESSION_TTL_SECONDS: 86400, // 24 hours
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_MINUTES: 15,
  DEFAULT_PLANS: [
    { planId: 'PLAN-GENTS-M', name: 'GENTS', durationDays: 30, price: 599, genderTarget: 'Male', active: 'true' },
    { planId: 'PLAN-LADIES-M', name: 'LADIES', durationDays: 30, price: 499, genderTarget: 'Female', active: 'true' }
  ],
  SHEETS: {
    Members: [
      'memberId', 'fullName', 'mobile', 'gender', 'age', 'heightCm',
      'currentWeightKg', 'targetWeightKg', 'fitnessGoal', 'emergencyContact',
      'preferredPlan', 'status', 'pinHash', 'failedAttempts', 'lockedUntil',
      'joiningDate', 'expiryDate', 'photoUrl', 'createdAt', 'updatedAt'
    ],
    Admins: [
      'adminId', 'name', 'mobile', 'email', 'passwordHash', 'role', 'active', 'createdAt'
    ],
    MembershipPlans: [
      'planId', 'name', 'durationDays', 'price', 'genderTarget', 'active', 'updatedAt'
    ],
    Memberships: [
      'membershipId', 'memberId', 'planId', 'planName', 'startDate', 'expiryDate',
      'monthlyFee', 'paymentStatus', 'subscriptionStatus', 'razorpaySubId', 'updatedAt'
    ],
    Attendance: [
      'attendanceId', 'memberId', 'memberName', 'date', 'checkInTime', 'status',
      'workoutSessionId', 'method', 'recordedBy'
    ],
    Payments: [
      'paymentId', 'receiptNo', 'memberId', 'memberName', 'membershipId', 'amount',
      'paymentDate', 'method', 'gatewayOrderId', 'gatewayPaymentId', 'status', 'recordedBy'
    ],
    WorkoutLibrary: [
      'exerciseId', 'name', 'muscleGroup', 'description', 'equipment', 'sets',
      'repsOrDuration', 'restSeconds', 'difficulty', 'imageUrl', 'videoUrl', 'active'
    ],
    WarmupLibrary: [
      'warmupId', 'name', 'muscleGroup', 'description', 'equipment', 'sets',
      'repsOrDuration', 'restSeconds', 'difficulty', 'imageUrl', 'videoUrl', 'active'
    ],
    WorkoutAssignments: [
      'assignmentId', 'memberId', 'goal', 'dayOfWeek', 'muscleGroups',
      'exercisesJson', 'notes', 'assignedBy', 'updatedAt'
    ],
    WorkoutSessions: [
      'sessionId', 'memberId', 'attendanceId', 'date', 'muscleGroups', 'status', 'completedAt'
    ],
    WorkoutSessionExercises: [
      'itemId', 'sessionId', 'exerciseId', 'exerciseName', 'sets', 'reps', 'completed'
    ],
    DietPlans: [
      'dietId', 'memberId', 'goal', 'caloriesTarget', 'proteinGrams', 'mealsJson', 'assignedBy', 'updatedAt'
    ],
    MemberProgress: [
      'progressId', 'memberId', 'date', 'weightKg', 'waistCm', 'photoUrl', 'notes'
    ],
    Notifications: [
      'notificationId', 'memberId', 'mobile', 'type', 'channel', 'message', 'status', 'sentAt'
    ],
    Settings: [
      'key', 'value', 'updatedAt'
    ],
    QRTokenLogs: [
      'tokenId', 'tokenHash', 'issuedAt', 'expiresAt', 'usedCount', 'active'
    ],
    AuditLogs: [
      'logId', 'timestamp', 'actorId', 'actorRole', 'action', 'targetId', 'details'
    ]
  }
};

function getSecretProp_(key, fallback = '') {
  return PropertiesService.getScriptProperties().getProperty(key) || fallback;
}
