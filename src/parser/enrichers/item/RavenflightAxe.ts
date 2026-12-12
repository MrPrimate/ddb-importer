import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemProperty } from "./_ItemActivities";
import { actionActivation, attackPatch, damagePatch, instantDuration, selfRange, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ravenflight Axe (Northlands Worldbook). Murder of Ravens: an extra 1d6 Slashing when one of your
 * allies is within 5 feet of the target. Swarm Attack, once per dawn (the item's use): the axe becomes
 * a 60-foot Cone of ravens and you make a ranged weapon attack with it against each creature of your
 * choice in the Cone, then it returns to your hand.
 */
export default class RavenflightAxe extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Murder of Ravens", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "You hit a creature with this axe while one of your allies is within 5 feet of it",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "slashing" })],
        range: specialRange("The creature you hit"),
        noeffect: true,
        requireMagic: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
      itemActivity("Swarm Attack", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        noConsumeTargets: false,
        addItemConsume: true,
        allowCritical: true,
        noTemplate: false,
        requireMagic: true,
        data: {
          attack: attackPatch({ type: "ranged", classification: "weapon" }),
          damage: damagePatch({ includeBase: true, parts: [] }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }, {
        generateAttack: true,
        includeBaseDamage: true,
        activationOverride: actionActivation("Release the axe: it becomes a 60-foot Cone of ravens. Roll the attack against each creature of your choice in the Cone, then it returns to your hand"),
        rangeOverride: selfRange(),
        targetOverride: targetPatch({
          type: "creature",
          count: "",
          choice: true,
          template: templatePatch({ count: "", contiguous: false, type: "cone", size: "60", width: "", height: "", units: "ft" }),
          override: true,
        }),
      }),
    ];
  }

}
