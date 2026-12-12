import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemFeature } from "./_ItemActivities";
import { attackPatch, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Phasing Bow (The Griffon's Saddlebag: Book Two): one record per bow or crossbow, and DDB's root
 * (typed as ammunition). A ranged hit deals an extra 1d4 force (DDB's, on the weapon's attack). 5
 * charges, all back at dawn (DDB's):
 * - Phasing Shot: a charge spent on a ranged attack slips the arrow partly into the Ethereal Plane,
 *   ignoring cover (even total cover) unless it is lead or over 1 foot thick, and a hit deals a
 *   further 3d4 force. Effects that block ethereal travel block the arrow.
 * - Phase Step: a bonus action and 3 charges fire an arrow at a point within the weapon's normal
 *   range; you teleport to the unoccupied space nearest where it strikes a solid surface.
 * DDB's "Restriction:" attack and the root's charge-spending damage are replaced.
 */
export default class PhasingWeapon extends WeaponProperties {

  /** The weapon's normal range, in feet (the root has none: 150, a longbow's). */
  get normalRange(): number {
    return (this.ddbParser as DDBItem | undefined)?.ddbDefinition?.range || 150;
  }

  /** DDB's root is ammunition whose base damage is the extra 1d4 force; a weapon's base is its own. */
  get isRoot(): boolean {
    return (this.ddbParser as DDBItem | undefined)?.parsingType !== "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const range = String(this.normalRange);
    const step = itemFeature("Phase Step", {
      type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
      activationType: "bonus",
      condition: "Speak the weapon's command word and fire an arrow at a point you can see within its normal range: when it hits a solid surface, you reappear in the unoccupied space nearest to that point",
      charges: "3",
      range: feetRange(range),
    });
    foundry.utils.setProperty(step, "overrides.data.teleport", { override: true, units: "ft", value: range });
    return [
      itemActivity("Phasing Shot", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationCondition: "A ranged attack, spending a charge: the target gains no benefit from cover, even total cover, unless it is lead or more than 1 foot thick (lower its cover by hand). Anything that blocks travel through the Ethereal Plane blocks the arrow",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        // attacks are exempt from the default attunement gate
        requireMagic: true,
        data: {
          attack: attackPatch({ type: "ranged", classification: "weapon" }),
          damage: damagePatch({
            includeBase: true,
            parts: [
              ...(this.isRoot ? [] : [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["force"] })]),
              DDBEnricherData.basicDamagePart({ number: 3, denomination: 4, types: ["force"] }),
            ],
          }),
          // ammunition has no range for the attack to inherit
          ...(this.isRoot ? { range: { value: range, long: String(this.normalRange * 4), units: "ft", special: "", override: true } } : {}),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
        targetType: "creature",
        targetCount: "1",
      }, {
        generateAttack: true,
        generateDamage: true,
        includeBaseDamage: true,
        generateRange: false,
      }),
      step,
    ];
  }

}
