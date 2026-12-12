import Invisibility from "../Generic/Invisibility";

/**
 * "Saidra gives herself the Invisible condition until the start of her next turn ... The condition
 * ends early immediately after Saidra deals damage": the Invisibility generic ending at the start
 * of her next turn, or on damage dealt with DAE and midi-qol, not on a spell or an action, and not
 * concentration. The half-speed flight is by hand.
 */
export default class ShadowVeil extends Invisibility {

  override get effects(): IDDBEffectHint[] {
    return super.effects.map(({ midiProperties: _midiProperties, ...effect }) => ({
      ...effect,
      // a legendary action, taken on another creature's turn: the turn it starts on is not hers
      options: { ...effect.options, expiry: "sourceStart" as const },
      daeSpecialDurations: ["DamageDealt"],
    }));
  }

}
