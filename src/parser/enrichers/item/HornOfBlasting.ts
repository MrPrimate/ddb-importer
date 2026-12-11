import DDBEnricherData from "../data/DDBEnricherData";
import { specialActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Horn of Blasting: the 30-foot cone with Deafened on a failed save, plus the explosion damage when the horn fails.
 */
export default class HornOfBlasting extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Blow Horn",
      data: {
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", type: "cone", size: "30", units: "ft" }),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [];
    // 2024: unattended nonmagical objects in the cone take 10d8 thunder with no save; the 2014
    // printing folds objects into the creature save instead
    if (this.is2024) {
      activities.push({
        init: {
          name: "Object Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          activationOverride: specialActivation("Nonmagical objects in the cone that aren't being worn or carried"),
          damageParts: [DDBEnricherData.basicDamagePart({ number: 10, denomination: 8, types: ["thunder"] })],
          targetOverride: targetPatch({
            type: "object",
            count: "",
            choice: false,
            special: "",
            template: templatePatch({ count: "", type: "cone", size: "30", units: "ft" }),
          }),
        },
        overrides: {
          rangeSelf: true,
        },
      });
    }
    activities.push({
      init: {
        name: "Explosion Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      },
      build: {
        generateDamage: true,
        generateActivation: true,
        generateTarget: true,
        generateRange: true,
        activationOverride: specialActivation("On a 20 percent chance each use, the horn explodes and deals this to the user"),
        damageParts: [DDBEnricherData.basicDamagePart({ number: 10, denomination: 6, types: ["force"] })],
        targetOverride: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
        }),
      },
      overrides: {
        rangeSelf: true,
      },
    });
    return activities;
  }

}
