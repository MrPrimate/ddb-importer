import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Knifewing Cape (Lairs of Etharis, Grim Hollow Campaign Guide): DDB's +1 AC stays; the slow fall
 * is the passive utility, named, with its trigger, and no falling damage is a transferred immunity
 * where dnd5e has falling damage, as the Nimbus Coronet.
 */
export default class KnifewingCape extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const falling = DDBEnricherData.ChangeHelper.fallingDamageChanges("You have Immunity to falling damage.");
    return falling.length > 0
      ? [{ name: "Knifewing Cape: Slow Fall", changes: falling, options: { transfer: true, description: "You take no damage from falling." } }]
      : [];
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Slow Fall",
      activationType: "special",
      activationCondition: "While wearing the cloak, when you fall: you descend 60 feet per round and take no damage from falling",
    };
  }

}
