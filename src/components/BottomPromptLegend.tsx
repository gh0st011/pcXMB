import { ResolvedGlyphFamily } from '../types/xmb';
import { ControllerButtonGlyph } from './Glyphs';

export interface PromptHint {
  button: 'confirm' | 'back' | 'options' | 'alt' | 'guide';
  label: string;
  keyHint: string;
  onClick?: () => void;
}

interface BottomPromptLegendProps {
  family: ResolvedGlyphFamily;
  prompts: PromptHint[];
}

export function BottomPromptLegend({ family, prompts }: BottomPromptLegendProps) {
  return (
    <footer className="fixed right-10 bottom-6 z-30 flex items-center gap-6 lg:right-14">
      {prompts.map((prompt) => (
        <button
          key={`${prompt.button}-${prompt.label}`}
          type="button"
          onClick={prompt.onClick}
          className="group flex items-center gap-2 rounded px-1.5 py-1 text-xs font-medium text-white/85 transition-opacity hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/60 xmb-text-shadow whitespace-nowrap shrink-0"
        >
          <ControllerButtonGlyph button={prompt.button} family={family} size={20} />
          <span>{prompt.label}</span>
          <span className="font-mono-tabular text-[10px] text-white/45 group-hover:text-white/70">
            {prompt.keyHint}
          </span>
        </button>
      ))}
    </footer>
  );
}
