import { useEffect, useRef } from 'react';
import { drawLabubuPortrait } from '../game/drawLabubu';
import type { LabubuCharacter } from '../game/types';

interface CharacterSelectCardProps {
  character: LabubuCharacter;
  selected: boolean;
  onSelect: (id: LabubuCharacter['id']) => void;
}

export function CharacterSelectCard({
  character,
  selected,
  onSelect,
}: CharacterSelectCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (canvasRef.current) {
      drawLabubuPortrait(canvasRef.current, character.palette, 78);
    }
  }, [character.palette]);

  return (
    <button
      type="button"
      data-selected={selected ? 'true' : 'false'}
      aria-pressed={selected}
      aria-label={`Выбрать Лабубу ${character.name} (${character.traitLabel})`}
      onClick={(e) => {
        e.currentTarget.blur();
        onSelect(character.id);
      }}
      className="char-card flex flex-col items-center rounded-xl px-2.5 py-2 text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
    >
      <canvas
        ref={canvasRef}
        className="w-[70px] h-[70px] sm:w-[78px] sm:h-[78px] pointer-events-none"
      />
      <span className="font-display text-sm font-bold text-[#2d1f18] leading-tight whitespace-nowrap">
        {character.name}
      </span>
      <span className="text-[11px] font-semibold text-[#685245] leading-tight whitespace-nowrap">
        {character.traitLabel}
      </span>
    </button>
  );
}
