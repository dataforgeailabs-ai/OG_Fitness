import React from 'react';
import { X, Play } from 'lucide-react';
import { ExerciseItem } from '../../types';

interface ExerciseDetailModalProps {
  exercise: ExerciseItem | null;
  onClose: () => void;
}

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  onClose,
}) => {
  if (!exercise) return null;

  const isGifOrImage =
    exercise.videoUrl &&
    /\.(gif|webp|png|jpg|jpeg)(\?.*)?$/i.test(exercise.videoUrl);

  const steps = exercise.description
    ? exercise.description
        .split(/\r?\n|\.\s+/)
        .map(s => s.trim())
        .filter(Boolean)
    : [
        `Set up in the proper starting position for ${exercise.name}.`,
        `Perform ${exercise.sets} sets of ${exercise.repsOrDuration} with controlled form.`,
        `Rest ${exercise.restSeconds} seconds between each set.`,
      ];

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${exercise.name} proper form exercise gif`
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl overflow-hidden bg-og-card border border-og-border shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* MuscleWiki-style Blue Header */}
        <div className="bg-blue-800 px-4 py-3.5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-white leading-tight">
              {exercise.name}
            </h2>
            <p className="text-[11px] text-blue-200">
              {exercise.muscleGroup} • {exercise.sets} sets × {exercise.repsOrDuration} • Rest {exercise.restSeconds}s
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 text-white hover:bg-white/20"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Media / GIF Section */}
        <div className="p-4 space-y-4">
          <div className="relative rounded-xl overflow-hidden bg-og-charcoal border border-og-border">
            <span className="absolute top-2 left-2 z-10 px-2.5 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-black">
              Novice
            </span>

            {isGifOrImage ? (
              <div className="grid grid-cols-2 gap-1 bg-black">
                <img
                  src={exercise.videoUrl}
                  alt={`${exercise.name} start view`}
                  className="w-full h-44 object-cover"
                />
                <img
                  src={exercise.videoUrl}
                  alt={`${exercise.name} angle view`}
                  className="w-full h-44 object-cover scale-x-[-1]"
                />
              </div>
            ) : exercise.videoUrl ? (
              <div className="p-6 text-center space-y-3">
                <Play className="w-10 h-10 text-og-neon mx-auto" />
                <a
                  href={exercise.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block px-4 py-2 rounded-xl bg-og-neon text-black text-xs font-black"
                >
                  Open Form Demo Video / GIF →
                </a>
              </div>
            ) : (
              <div className="p-6 text-center space-y-3">
                <p className="text-xs text-og-muted">
                  No GIF uploaded yet in your Google Sheet (`Exercises` tab).
                </p>
                <a
                  href={youtubeSearchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block px-4 py-2 rounded-xl bg-og-neon text-black text-xs font-black"
                >
                  Watch Form Demo →
                </a>
              </div>
            )}
          </div>

          {/* Numbered Step-by-Step Instructions */}
          <div className="space-y-3">
            {steps.map((step, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-blue-800 text-white text-xs font-black flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <p className="text-xs text-zinc-200 leading-relaxed pt-1">
                  {step}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};