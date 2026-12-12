import _MonsterArmorClass from "./_MonsterArmorClass";

/**
 * An AC reaction given to the creature hit, the source or an ally. midi-qol aims a reaction it
 * offers at the attacker, so the reaction is left to the GM's manual use (the hit creature targeted).
 */
export default class Protection extends _MonsterArmorClass {
  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    return activity ? { ...activity, midiManualReaction: true } : null;
  }
}
