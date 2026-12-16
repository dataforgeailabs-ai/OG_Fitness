const WorkoutService = {
  getLibrary() {
    const exercises = DB.findAll('WorkoutLibrary').filter(e => String(e.active) !== 'false');
    const warmups = DB.findAll('WarmupLibrary').filter(w => String(w.active) !== 'false');
    return { exercises, warmups };
  },

  saveExercise(session, payload) {
    const isWarmup = payload.libraryType === 'WARMUP';
    const sheet = isWarmup ? 'WarmupLibrary' : 'WorkoutLibrary';
    const idField = isWarmup ? 'warmupId' : 'exerciseId';

    if (payload[idField]) {
      return DB.updateById(sheet, idField, payload[idField], {
        name: payload.name,
        muscleGroup: payload.muscleGroup,
        description: payload.description || '',
        equipment: payload.equipment || 'Gym Equipment',
        sets: Number(payload.sets || 3),
        repsOrDuration: payload.repsOrDuration || '10-12 reps',
        restSeconds: Number(payload.restSeconds || 60),
        difficulty: payload.difficulty || 'Intermediate',
        imageUrl: payload.imageUrl || '',
        videoUrl: payload.videoUrl || '',
        active: payload.active !== undefined ? String(payload.active) : 'true'
      });
    }

    const newId = DB.generateId(isWarmup ? 'WRM' : 'EXC');
    return DB.insert(sheet, {
      [idField]: newId,
      name: payload.name,
      muscleGroup: payload.muscleGroup,
      description: payload.description || '',
      equipment: payload.equipment || 'Gym Equipment',
      sets: Number(payload.sets || 3),
      repsOrDuration: payload.repsOrDuration || '10-12 reps',
      restSeconds: Number(payload.restSeconds || 60),
      difficulty: payload.difficulty || 'Intermediate',
      imageUrl: payload.imageUrl || '',
      videoUrl: payload.videoUrl || '',
      active: 'true'
    });
  },

  deleteExercise(session, payload) {
    const isWarmup = payload.libraryType === 'WARMUP';
    const sheet = isWarmup ? 'WarmupLibrary' : 'WorkoutLibrary';
    const idField = isWarmup ? 'warmupId' : 'exerciseId';
    DB.deleteById(sheet, idField, payload.id);
    return { deleted: true };
  },

  assignWorkout(session, payload) {
    const { memberId, goal, dayOfWeek, muscleGroups, exercises, notes } = payload;
    if (!memberId) throw new Error('memberId is required.');
    const assignmentId = DB.generateId('ASN');
    const record = DB.insert('WorkoutAssignments', {
      assignmentId,
      memberId,
      goal: goal || '',
      dayOfWeek: dayOfWeek || 'ALL',
      muscleGroups: Array.isArray(muscleGroups) ? muscleGroups.join(', ') : muscleGroups,
      exercisesJson: JSON.stringify(exercises || []),
      notes: notes || '',
      assignedBy: session.userId,
      updatedAt: DB.nowISO()
    });
    DB.audit(session.userId, 'ADMIN', 'WORKOUT_ASSIGNED', assignmentId, { memberId });
    return record;
  },

  saveMemberSession(session, payload) {
    const { attendanceId, muscleGroups, exercises } = payload;
    const sessionId = DB.generateId('WKS');
    const now = DB.nowISO();

    const wks = DB.insert('WorkoutSessions', {
      sessionId,
      memberId: session.userId,
      attendanceId: attendanceId || '',
      date: DB.todayDate(),
      muscleGroups: Array.isArray(muscleGroups) ? muscleGroups.join(', ') : muscleGroups,
      status: 'COMPLETED',
      completedAt: now
    });

    const items = (exercises || []).map(ex => ({
      itemId: DB.generateId('WKI'),
      sessionId,
      exerciseId: ex.exerciseId || '',
      exerciseName: ex.name,
      sets: ex.sets || 3,
      reps: ex.repsOrDuration || '12',
      completed: ex.completed ? 'true' : 'false'
    }));
    if (items.length > 0) {
      DB.insertBatch('WorkoutSessionExercises', items);
    }

    if (attendanceId) {
      try {
        DB.updateById('Attendance', 'attendanceId', attendanceId, { workoutSessionId: sessionId });
      } catch (e) {}
    }

    return wks;
  },

  assignDietPlan(session, payload) {
    const { memberId, goal, caloriesTarget, proteinGrams, meals } = payload;
    const dietId = DB.generateId('DIT');
    return DB.insert('DietPlans', {
      dietId,
      memberId,
      goal: goal || '',
      caloriesTarget: Number(caloriesTarget || 2000),
      proteinGrams: Number(proteinGrams || 120),
      mealsJson: JSON.stringify(meals || []),
      assignedBy: session.userId,
      updatedAt: DB.nowISO()
    });
  },

  seedStarterLibrary(forceReset) {
    const workoutSheet = DB.getSheet('WorkoutLibrary');
    if (forceReset && workoutSheet.getLastRow() > 1) {
      workoutSheet.deleteRows(2, workoutSheet.getLastRow() - 1);
    }

    if (DB.findAll('WorkoutLibrary').length === 0) {
      const starters = {
        Chest: ['Bench Press', 'Incline Bench Press', 'Decline Bench Press', 'Dumbbell Bench Press', 'Incline Dumbbell Press', 'Dumbbell Fly', 'Cable Crossover', 'Pec Deck', 'Push-ups', 'Machine Chest Press'],
        Back: ['Lat Pulldown', 'Seated Cable Row', 'Bent-over Row', 'Single-arm Dumbbell Row', 'T-Bar Row', 'Straight-arm Pulldown', 'Chest-supported Row', 'Reverse Grip Pulldown', 'Assisted Pull-ups', 'Back Extension'],
        Biceps: ['Barbell Curl', 'Dumbbell Curl', 'Hammer Curl', 'Concentration Curl', 'Preacher Curl', 'Cable Curl', 'Incline Dumbbell Curl', 'Reverse Curl', 'EZ Bar Curl', 'Machine Curl'],
        Triceps: ['Cable Pushdown', 'Rope Pushdown', 'Overhead Extension', 'Skull Crushers', 'Close Grip Bench Press', 'Dumbbell Kickback', 'Single-arm Cable Extension', 'Reverse Grip Pushdown', 'Assisted Dips', 'Machine Triceps Extension'],
        Shoulders: ['Shoulder Press', 'Dumbbell Shoulder Press', 'Lateral Raises', 'Front Raises', 'Rear Delt Fly', 'Face Pull', 'Arnold Press', 'Machine Shoulder Press', 'Cable Lateral Raise', 'Upright Row'],
        Legs: ['Squats', 'Leg Press', 'Leg Extension', 'Leg Curl', 'Romanian Deadlift', 'Lunges', 'Bulgarian Split Squat', 'Calf Raises', 'Hip Thrust', 'Glute Bridge'],
        Abs: ['Crunches', 'Reverse Crunches', 'Leg Raises', 'Plank', 'Side Plank', 'Bicycle Crunches', 'Cable Crunches', 'Russian Twists', 'Mountain Climbers', 'Dead Bug'],
        Cardio: ['Treadmill Walking', 'Treadmill Running', 'Cycling', 'Elliptical', 'Stair Climber', 'Rowing Machine', 'Brisk Walking', 'Low-impact Cardio']
      };

      const batch = [];
      Object.entries(starters).forEach(([group, list]) => {
        list.forEach(name => {
          batch.push({
            exerciseId: DB.generateId('EXC'),
            name,
            muscleGroup: group,
            description: `Controlled ${name} focusing on full range of motion and proper form.`,
            equipment: group === 'Cardio' ? 'Cardio Machine' : 'Gym Equipment',
            sets: group === 'Cardio' ? 1 : 3,
            repsOrDuration: group === 'Cardio' ? '15-20 mins' : '10-12 reps',
            restSeconds: 60,
            difficulty: 'All Levels',
            imageUrl: '',
            videoUrl: '',
            active: 'true'
          });
        });
      });
      DB.insertBatch('WorkoutLibrary', batch);
    }

    if (DB.findAll('WarmupLibrary').length === 0) {
      const warmups = [
        ['Chest', 'Arm Circles & Band Pull-Aparts', '2 sets x 15 reps'],
        ['Back', 'Cat-Cow & Scapular Pull-ups', '2 sets x 12 reps'],
        ['Biceps', 'Light Dumbbell Curls & Wrist Rotations', '2 sets x 15 reps'],
        ['Triceps', 'Overhead Band Extensions & Arm Swings', '2 sets x 15 reps'],
        ['Shoulders', 'Rotator Cuff External Rotations', '2 sets x 15 reps'],
        ['Legs', 'Bodyweight Squats & Leg Swings', '2 sets x 15 reps'],
        ['Abs', 'Torso Twists & Dead Bug Activation', '2 sets x 30 sec']
      ];
      const warmupBatch = warmups.map(([group, name, reps]) => ({
        warmupId: DB.generateId('WRM'),
        name,
        muscleGroup: group,
        description: `Dynamic mobility warm-up before ${group} training.`,
        equipment: 'Bodyweight / Light Band',
        sets: 2,
        repsOrDuration: reps,
        restSeconds: 30,
        difficulty: 'Beginner',
        imageUrl: '',
        videoUrl: '',
        active: 'true'
      }));
      DB.insertBatch('WarmupLibrary', warmupBatch);
    }
  }
};
