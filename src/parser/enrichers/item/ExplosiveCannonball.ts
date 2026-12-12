import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch, instantDuration, limitedUses, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Explosive Cannonball (Steinhardt's Guide to the Eldritch Hunt): cannon ammunition, so it is a
 * cannonball consumable the Steinhardt's Cannon can fire. A creature it hits takes the weapon's damage
 * and each creature within 10 feet of it makes a Dexterity save (DC 8 + your Strength modifier and
 * Proficiency Bonus) or takes 2d8 Fire; on a miss it fails to detonate.
 */
export default class ExplosiveCannonball extends DDBEnricherData {

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "consumable",
      parsingType: "consumable",
      systemType: { value: "ammo" },
    };
  }

  // the stub's subtype does not survive the wondrous parse; ammunition is spent by the firing weapon,
  // not by uses of its own
  override get override(): IDDBOverrideData {
    return {
      data: { "system.type.subtype": "cannonballs" },
      uses: limitedUses({ max: "", autoDestroy: false }),
    };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Detonate",
      activationType: "special",
      activationCondition: "When the cannonball hits a creature, which takes the weapon's normal damage: each creature within 10 feet of it. On a miss it fails to detonate",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        // the Strength save DC calculation would also add spell save DC bonuses
        save: activitySave({ ability: ["dex"], dc: "8 + @abilities.str.mod + @prof" }),
        damage: damagePatch({
          onSave: "none",
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["fire"] })],
        }),
        range: specialRange("The creature the cannonball hits"),
        duration: instantDuration(),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature within 10 feet of the creature hit",
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "10", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
