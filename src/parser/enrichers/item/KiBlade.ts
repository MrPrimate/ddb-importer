import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Ki Blade (The Griffon's Saddlebag: Book Two, attunement by a monk): a +2 shortsword (DDB's) that
 * raises your ki point maximum by 2 while attuned (dnd5e has no bonus field on the Monk's pool: by
 * hand). Using Deflect Missiles while holding it, you can strike the missile instead of catching it:
 * the damage is reduced by an extra 1d10 (a roll), a missile reduced to 0 is destroyed unless magical,
 * and you can then spend 1 ki point to use Deflect Missiles again that turn. The ki point is spent
 * from the Monk's pool by identifier (`monks-focus`, as Ki and Monk's Focus both are) only on an
 * imported character that has it, as dnd5e warns on the sheet about a missing consumption target.
 */
export default class KiBlade extends DDBEnricherData {

  get hasKi(): boolean {
    if (this.ddbParser?.isMuncher) return false;
    return ["Ki", "Monk's Focus"].some((featureName) => this.hasClassFeature({ featureName, className: "Monk" }));
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const strike = itemFeature("Strike the Missile", {
      condition: "You use Deflect Missiles (Deflect Attacks against a ranged attack) while holding the blade and attack the missile instead of catching it: the damage is reduced by an extra 1d10. Reduced to 0, the missile is destroyed, or falls at your feet if it is magical",
      roll: activityRoll({ formula: "1d10", name: "Extra Damage Reduction" }),
    });
    const again = itemFeature("Deflect Again", {
      condition: this.hasKi
        ? "After you strike a missile with the blade: use Deflect Missiles (Deflect Attacks) again on the same turn"
        : "After you strike a missile with the blade: spend 1 ki (Focus) point to use Deflect Missiles (Deflect Attacks) again on the same turn",
    });
    if (this.hasKi) {
      foundry.utils.mergeObject(again.overrides as object, {
        noConsumeTargets: false,
        additionalConsumptionTargets: [{ type: "itemUses", target: "feat:monks-focus", value: "1", scaling: { mode: "", formula: "" } }],
      });
    }
    return [strike, again];
  }

}
