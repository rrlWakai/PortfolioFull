import { Volume2, VolumeX } from "lucide-react";
import { isSfxEnabled, setSfxEnabled, useSfxEnabled } from "../../lib/sfx";

export const SoundToggle = () => {
  const enabled = useSfxEnabled();

  return (
    <button
      className="sfx-toggle"
      type="button"
      aria-label={enabled ? "Mute sound effects" : "Turn on sound effects"}
      aria-pressed={enabled}
      onClick={() => setSfxEnabled(!isSfxEnabled())}
    >
      {enabled ? (
        <Volume2 size={17} strokeWidth={1.5} />
      ) : (
        <VolumeX size={17} strokeWidth={1.5} />
      )}
    </button>
  );
};
