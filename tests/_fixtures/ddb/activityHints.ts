/**
 * Readers for what an activity hint ends up setting, whichever form the enricher wrote it in: the
 * declarative override field, or the raw dnd5e shape inside `overrides.data`. The factory applies the
 * field first and merges `data` over it, so `data` wins, as it does here. Tests that read these
 * survive an enricher moving from one form to the other.
 */

interface IHintLike {
  overrides?: {
    requireMagic?: boolean;
    midiOtherActivityCompatible?: boolean;
    data?: {
      visibility?: { requireMagic?: boolean };
      midiProperties?: { otherActivityCompatible?: boolean };
    };
  };
}

/** The `visibility.requireMagic` the hint gives its activity. */
export function hintRequireMagic(hint: IHintLike | undefined): boolean | undefined {
  return hint?.overrides?.data?.visibility?.requireMagic ?? hint?.overrides?.requireMagic;
}

/** The `midiProperties.otherActivityCompatible` the hint gives its activity. */
export function hintMidiCompatible(hint: IHintLike | undefined): boolean | undefined {
  return hint?.overrides?.data?.midiProperties?.otherActivityCompatible ?? hint?.overrides?.midiOtherActivityCompatible;
}
