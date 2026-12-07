import WeaponProperties from "./_WeaponProperties";
import { itemCheck, objectFormTransform } from "./_ItemActivities";

/**
 * Braided Quarterstaff (The Griffon's Saddlebag: Book One): a bonus action and command word loosen
 * it into 50 feet of rope and back (a self-targeted Transform enchant, "(Rope)", which can't attack).
 * A creature Restrained by the rope when it tightens needs an action and a DC 15 Strength
 * (Athletics) check, its own or an adjacent creature's, to get free (Escape the Rope); only magic
 * breaks the rope (the condition).
 */
export default class BraidedQuarterstaff extends WeaponProperties {

  get rope(): ReturnType<typeof objectFormTransform> {
    return objectFormTransform({
      form: "Rope",
      activationType: "bonus",
      condition: "Speak the command word: the staff loosens into a 50-foot rope, or the rope tightens back into the staff. A creature Restrained by the rope when it tightens is held fast: an action and a DC 15 Strength (Athletics) check, by it or a creature within 5 feet, frees it. Only magic can break the rope, which then stays a nonmagical rope",
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const escape = itemCheck("Escape the Rope", {
      ability: "str",
      skill: "ath",
      dc: "15",
      condition: "A creature Restrained by the rope when it tightened, or a creature within 5 feet of it, frees it on a success",
    });
    // the check is the restrained creature's, not a target within the staff's reach
    foundry.utils.setProperty(escape, "overrides.data.range", { value: null, units: "spec", special: "The creature the rope holds", override: true });
    // midi would otherwise offer the escape check on every staff hit
    foundry.utils.setProperty(escape, "overrides.data.midiProperties", { otherActivityCompatible: false });
    return [this.rope.activity, escape];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [this.rope.effect];
  }

}
