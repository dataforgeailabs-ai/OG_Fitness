import { apiRequest } from './api';
import { ExerciseItem } from '../types';

export const workoutService = {
  getLibrary(isAdmin = false) {
    return apiRequest<{ exercises: ExerciseItem[]; warmups: ExerciseItem[] }>(
      isAdmin ? 'admin.workouts.library' : 'member.workouts.library'
    );
  },
  saveExercise(payload: Record<string, unknown>) {
    return apiRequest('admin.workouts.save', payload);
  },
  deleteExercise(libraryType: 'WORKOUT' | 'WARMUP', id: string) {
    return apiRequest('admin.workouts.delete', { libraryType, id });
  },
  assignWorkout(payload: Record<string, unknown>) {
    return apiRequest('admin.workouts.assign', payload);
  },
  assignDiet(payload: Record<string, unknown>) {
    return apiRequest('admin.diet.assign', payload);
  },
  saveMemberSession(payload: { attendanceId?: string; muscleGroups: string[]; exercises: ExerciseItem[] }) {
    return apiRequest('member.workouts.saveSession', payload);
  }
};
