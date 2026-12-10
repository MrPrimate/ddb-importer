import Invisibility from "../Generic/Invisibility";

/**
 * "The reaper magically turns invisible until the start of its next turn. This invisibility ends
 * if the reaper makes an attack roll, makes a damage roll, or casts a spell": the shared
 * Invisibility effects, ending at the start of the reaper's next turn or on an attack, a spell or
 * damage dealt (DAE), and, unlike the spell, taking no concentration.
 */
export default class ShroudSelf extends Invisibility {

  override get effects(): IDDBEffectHint[] {
    const untilNextTurn = (/\binvisible until the start of its next turn\b/i).test(this.ddbParser?.strippedHtml ?? "");
    return super.effects.map((effect) => (untilNextTurn
      ? {
        ...effect,
        options: { ...effect.options, expiry: "sourceStart" },
        daeSpecialDurations: ["1Attack", "1Spell", "DamageDealt"],
        midiProperties: { ...effect.midiProperties, concentration: false },
      }
      : effect));
  }

}
