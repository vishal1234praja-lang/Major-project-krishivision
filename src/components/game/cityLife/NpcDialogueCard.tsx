import { MessageCircle, X } from 'lucide-react';
import { useState } from 'react';
import type { InteractiveNpcSpec } from '../../../game/cityLife/types';

interface NpcDialogueCardProps {
  nearbyNpc: InteractiveNpcSpec | null;
  activeNpc: InteractiveNpcSpec | null;
  onTalk: (npc: InteractiveNpcSpec) => void;
  onClose: () => void;
  isTouch: boolean;
  isDriving: boolean;
}

/**
 * Contextual "Talk" prompt and compact Jabalpur NPC conversation drawer.
 * Uses solid semi-transparent dark styling (zero backdrop-blur for smooth WebGL performance).
 */
export function NpcDialogueCard({
  nearbyNpc,
  activeNpc,
  onTalk,
  onClose,
  isTouch,
  isDriving,
}: NpcDialogueCardProps) {
  const [selectedReply, setSelectedReply] = useState<string | null>(null);
  const [lastNpcId, setLastNpcId] = useState<string | null>(null);

  if (activeNpc && activeNpc.id !== lastNpcId) {
    setLastNpcId(activeNpc.id);
    setSelectedReply(null);
  }

  // Open conversation panel
  if (activeNpc) {
    const displayedText = selectedReply ?? activeNpc.greeting;
    return (
      <div className="pointer-events-auto fixed bottom-24 left-1/2 z-30 w-[min(460px,92vw)] -translate-x-1/2 rounded-xl border border-amber-300/45 bg-[#191714]/95 p-4 text-stone-100 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-amber-300" />
              <h2 className="text-sm font-bold tracking-wide text-[#fdf9f0]">
                {activeNpc.name}
              </h2>
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-amber-200/80">
              {activeNpc.role} · {activeNpc.districtLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedReply(null);
              onClose();
            }}
            aria-label="Close conversation"
            className="rounded-md bg-white/10 p-1.5 text-stone-200 transition-colors hover:bg-white/20"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="mt-3 rounded-lg bg-white/7 px-3 py-2.5 text-xs leading-relaxed text-stone-100">
          “{displayedText}”
        </p>

        <div className="mt-3 flex flex-col gap-1.5">
          {activeNpc.lines.map((line) => (
            <button
              key={line.prompt}
              type="button"
              onClick={() => setSelectedReply(line.reply)}
              className="w-full rounded-lg border border-white/12 bg-white/6 px-3 py-2 text-left text-xs font-medium text-amber-100 transition-colors hover:border-amber-300/45 hover:bg-amber-400/15"
            >
              {line.prompt}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Contextual nearby NPC prompt (only while on foot)
  if (!nearbyNpc || isDriving) return null;

  return (
    <div className="pointer-events-auto fixed bottom-36 left-1/2 z-30 -translate-x-1/2">
      <button
        type="button"
        onClick={() => onTalk(nearbyNpc)}
        className="flex items-center gap-2 rounded-lg border border-amber-300/55 bg-[#1b1a17]/92 px-4 py-2 text-xs font-semibold text-[#fdf9f0] shadow-lg transition-colors hover:bg-amber-500 hover:text-stone-950 whitespace-nowrap"
      >
        <MessageCircle className="h-3.5 w-3.5 text-amber-300" />
        <span>
          {isTouch ? `Talk · ${nearbyNpc.name}` : `Press F · Talk to ${nearbyNpc.name}`}
        </span>
      </button>
    </div>
  );
}
