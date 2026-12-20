import React, { useState } from 'react';
import { RotateCw, ExternalLink } from 'lucide-react';

interface MuscleBodyMapProps {
  gender?: string;
  selectedGroup: string;
  onSelectGroup: (group: string) => void;
}

const MUSCLEWIKI_SLUG: Record<string, string> = {
  Chest: 'chest',
  Back: 'lats',
  Shoulders: 'shoulders',
  Biceps: 'biceps',
  Triceps: 'triceps',
  Abs: 'abs',
  Legs: 'quads',
  Glutes: 'glutes',
  Hamstrings: 'hamstrings',
  Calves: 'calves',
  Forearms: 'forearms',
  Traps: 'traps',
  LowerBack: 'lowerback',
};

export const MuscleBodyMap: React.FC<MuscleBodyMapProps> = ({
  gender = 'Male',
  selectedGroup,
  onSelectGroup,
}) => {
  const isFemaleDefault = String(gender).toLowerCase().startsWith('f');
  const [bodyType, setBodyType] = useState<'MALE' | 'FEMALE'>(
    isFemaleDefault ? 'FEMALE' : 'MALE'
  );
  const [view, setView] = useState<'FRONT' | 'BACK'>('FRONT');

  const isSelected = (group: string) => selectedGroup === group;
  const fillFor = (group: string) => (isSelected(group) ? '#39FF14' : '#27272a');
  const strokeFor = (group: string) => (isSelected(group) ? '#39FF14' : '#52525b');

  const handleTap = (group: string) => {
    onSelectGroup(selectedGroup === group ? 'ALL' : group);
  };

  const shoulderOffset = bodyType === 'FEMALE' ? 6 : 0;
  const waistInset = bodyType === 'FEMALE' ? 6 : 0;

  const muscleWikiUrl =
    selectedGroup !== 'ALL' && MUSCLEWIKI_SLUG[selectedGroup]
      ? `https://musclewiki.com/${bodyType.toLowerCase()}/${MUSCLEWIKI_SLUG[selectedGroup]}`
      : null;

  return (
    <div className="bg-og-card border border-og-border rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-base font-black text-white">Interactive Muscle Map</h2>
          <p className="text-[11px] text-og-muted">
            Tap any muscle to filter workouts or open MuscleWiki
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-og-charcoal border border-og-border p-0.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setBodyType('MALE')}
              className={`px-2.5 py-1 rounded-lg transition ${
                bodyType === 'MALE' ? 'bg-zinc-700 text-white' : 'text-zinc-400'
              }`}
            >
              Male
            </button>
            <button
              type="button"
              onClick={() => setBodyType('FEMALE')}
              className={`px-2.5 py-1 rounded-lg transition ${
                bodyType === 'FEMALE' ? 'bg-zinc-700 text-white' : 'text-zinc-400'
              }`}
            >
              Female
            </button>
          </div>

          <button
            type="button"
            onClick={() => setView(v => (v === 'FRONT' ? 'BACK' : 'FRONT'))}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-og-neon text-black text-[11px] font-black transition hover:opacity-90"
          >
            <RotateCw className="w-3.5 h-3.5" />
            {view === 'FRONT' ? 'Back' : 'Front'}
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center bg-og-charcoal/70 rounded-2xl py-4 border border-og-border/60">
        <span className="text-[10px] font-bold tracking-widest uppercase text-og-muted mb-2">
          {bodyType} • {view} VIEW
        </span>

        {view === 'FRONT' ? (
          <svg viewBox="0 0 220 380" className="w-52 h-80 select-none" aria-label="Front muscle map">
            <circle cx="110" cy="30" r="18" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
            <rect x="101" y="48" width="18" height="14" rx="4" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />

            <g onClick={() => handleTap('Shoulders')} className="cursor-pointer transition">
              <path
                d={`M${68 + shoulderOffset},66 Q${54 + shoulderOffset},72 ${52 + shoulderOffset},92 L${68 + shoulderOffset},96 L${74 + shoulderOffset},70 Z`}
                fill={fillFor('Shoulders')}
                stroke={strokeFor('Shoulders')}
                strokeWidth="1.5"
              />
              <path
                d={`M${152 - shoulderOffset},66 Q${166 - shoulderOffset},72 ${168 - shoulderOffset},92 L${152 - shoulderOffset},96 L${146 - shoulderOffset},70 Z`}
                fill={fillFor('Shoulders')}
                stroke={strokeFor('Shoulders')}
                strokeWidth="1.5"
              />
            </g>

            <g onClick={() => handleTap('Chest')} className="cursor-pointer transition">
              <path
                d={`M${75 + shoulderOffset},66 L108,68 L108,104 Q${88 + waistInset},106 ${72 + shoulderOffset},96 Z`}
                fill={fillFor('Chest')}
                stroke={strokeFor('Chest')}
                strokeWidth="1.5"
              />
              <path
                d={`M${145 - shoulderOffset},66 L112,68 L112,104 Q${132 - waistInset},106 ${148 - shoulderOffset},96 Z`}
                fill={fillFor('Chest')}
                stroke={strokeFor('Chest')}
                strokeWidth="1.5"
              />
            </g>

            <g onClick={() => handleTap('Biceps')} className="cursor-pointer transition">
              <rect x={48 + shoulderOffset} y="96" width="17" height="42" rx="8" fill={fillFor('Biceps')} stroke={strokeFor('Biceps')} strokeWidth="1.5" />
              <rect x={155 - shoulderOffset} y="96" width="17" height="42" rx="8" fill={fillFor('Biceps')} stroke={strokeFor('Biceps')} strokeWidth="1.5" />
              <rect x={44 + shoulderOffset} y="141" width="15" height="44" rx="7" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
              <rect x={161 - shoulderOffset} y="141" width="15" height="44" rx="7" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
            </g>

            <g onClick={() => handleTap('Abs')} className="cursor-pointer transition">
              <rect x={86 + waistInset} y="108" width={22 - waistInset} height="18" rx="4" fill={fillFor('Abs')} stroke={strokeFor('Abs')} strokeWidth="1.5" />
              <rect x="112" y="108" width={22 - waistInset} height="18" rx="4" fill={fillFor('Abs')} stroke={strokeFor('Abs')} strokeWidth="1.5" />
              <rect x={86 + waistInset} y="129" width={22 - waistInset} height="18" rx="4" fill={fillFor('Abs')} stroke={strokeFor('Abs')} strokeWidth="1.5" />
              <rect x="112" y="129" width={22 - waistInset} height="18" rx="4" fill={fillFor('Abs')} stroke={strokeFor('Abs')} strokeWidth="1.5" />
              <rect x={88 + waistInset} y="150" width={20 - waistInset} height="20" rx="4" fill={fillFor('Abs')} stroke={strokeFor('Abs')} strokeWidth="1.5" />
              <rect x="112" y="150" width={20 - waistInset} height="20" rx="4" fill={fillFor('Abs')} stroke={strokeFor('Abs')} strokeWidth="1.5" />
            </g>

            <g onClick={() => handleTap('Legs')} className="cursor-pointer transition">
              <path d={`M${76 - waistInset / 2},184 L106,184 L102,266 L78,266 Z`} fill={fillFor('Legs')} stroke={strokeFor('Legs')} strokeWidth="1.5" />
              <path d={`M114,184 L${144 + waistInset / 2},184 L142,266 L118,266 Z`} fill={fillFor('Legs')} stroke={strokeFor('Legs')} strokeWidth="1.5" />
              <path d="M80,274 L101,274 L97,348 L83,348 Z" fill={fillFor('Legs')} stroke={strokeFor('Legs')} strokeWidth="1.5" />
              <path d="M119,274 L140,274 L137,348 L123,348 Z" fill={fillFor('Legs')} stroke={strokeFor('Legs')} strokeWidth="1.5" />
            </g>
          </svg>
        ) : (
          <svg viewBox="0 0 220 380" className="w-52 h-80 select-none" aria-label="Back muscle map">
            <circle cx="110" cy="30" r="18" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
            <rect x="101" y="48" width="18" height="14" rx="4" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />

            <g onClick={() => handleTap('Shoulders')} className="cursor-pointer transition">
              <path
                d={`M${68 + shoulderOffset},66 Q${54 + shoulderOffset},72 ${52 + shoulderOffset},92 L${68 + shoulderOffset},96 L${74 + shoulderOffset},70 Z`}
                fill={fillFor('Shoulders')}
                stroke={strokeFor('Shoulders')}
                strokeWidth="1.5"
              />
              <path
                d={`M${152 - shoulderOffset},66 Q${166 - shoulderOffset},72 ${168 - shoulderOffset},92 L${152 - shoulderOffset},96 L${146 - shoulderOffset},70 Z`}
                fill={fillFor('Shoulders')}
                stroke={strokeFor('Shoulders')}
                strokeWidth="1.5"
              />
            </g>

            <g onClick={() => handleTap('Back')} className="cursor-pointer transition">
              <path
                d={`M${75 + shoulderOffset},66 L${145 - shoulderOffset},66 L${138 - waistInset},128 L${126 - waistInset},168 L${94 + waistInset},168 L${82 + waistInset},128 Z`}
                fill={fillFor('Back')}
                stroke={strokeFor('Back')}
                strokeWidth="1.5"
              />
            </g>

            <g onClick={() => handleTap('Triceps')} className="cursor-pointer transition">
              <rect x={48 + shoulderOffset} y="96" width="17" height="42" rx="8" fill={fillFor('Triceps')} stroke={strokeFor('Triceps')} strokeWidth="1.5" />
              <rect x={155 - shoulderOffset} y="96" width="17" height="42" rx="8" fill={fillFor('Triceps')} stroke={strokeFor('Triceps')} strokeWidth="1.5" />
              <rect x={44 + shoulderOffset} y="141" width="15" height="44" rx="7" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
              <rect x={161 - shoulderOffset} y="141" width="15" height="44" rx="7" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
            </g>

            <g onClick={() => handleTap('Legs')} className="cursor-pointer transition">
              <path d={`M${76 - waistInset / 2},174 L108,174 L108,210 L${76 - waistInset / 2},206 Z`} fill={fillFor('Legs')} stroke={strokeFor('Legs')} strokeWidth="1.5" />
              <path d={`M112,174 L${144 + waistInset / 2},174 L${144 + waistInset / 2},206 L112,210 Z`} fill={fillFor('Legs')} stroke={strokeFor('Legs')} strokeWidth="1.5" />
              <path d="M78,214 L104,214 L101,268 L80,268 Z" fill={fillFor('Legs')} stroke={strokeFor('Legs')} strokeWidth="1.5" />
              <path d="M116,214 L142,214 L140,268 L119,268 Z" fill={fillFor('Legs')} stroke={strokeFor('Legs')} strokeWidth="1.5" />
              <path d="M80,275 L101,275 L97,348 L83,348 Z" fill={fillFor('Legs')} stroke={strokeFor('Legs')} strokeWidth="1.5" />
              <path d="M119,275 L140,275 L137,348 L123,348 Z" fill={fillFor('Legs')} stroke={strokeFor('Legs')} strokeWidth="1.5" />
            </g>
          </svg>
        )}

        <div className="mt-2 flex items-center gap-2 text-xs">
          <span className="text-og-muted">Selected:</span>
          <span className="px-2.5 py-0.5 rounded-full bg-og-neon/15 border border-og-neon/50 text-og-neon font-bold">
            {selectedGroup === 'ALL' ? 'All Muscles' : selectedGroup}
          </span>
          {selectedGroup !== 'ALL' && (
            <button
              type="button"
              onClick={() => onSelectGroup('ALL')}
              className="text-[11px] text-zinc-400 underline"
            >
              Reset
            </button>
          )}
        </div>

        {muscleWikiUrl && (
          <a
            href={muscleWikiUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black transition w-[90%]"
          >
            Open {selectedGroup} on MuscleWiki ({bodyType})
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );
};