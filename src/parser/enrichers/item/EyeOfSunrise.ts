import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";

/**
 * Eye of Sunrise (Flee, Mortals!): a bonus action toggles red light (10 feet bright, 10 more dim),
 * and once per dawn (DDB's use) an action unleashes a 30-foot cone explosion, DC 15 Dexterity for
 * 5d6 fire plus 5d6 force, half on a success; unattended structures and objects in the cone take
 * 10d6 fire plus 10d6 force. The parse merged both into one bonus-action save with every die.
 */
export default class EyeOfSunrise extends DDBEnricherData {

  static LIGHT = "Shed Light";

  static CONE: { type: TTemplate; size: string } = { type: "cone", size: "30" };

  override get activity(): IDDBActivityData {
    return {
      name: "Fiery Explosion",
      primaryOnly: true,
      activationType: "action",
      activationCondition: "Raise the gauntlet; the explosion can be heard 300 feet away",
      overrideActivation: true,
      data: {
        range: { value: "", units: "self", special: "", override: true },
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "" },
          template: { ...EyeOfSunrise.CONE, units: "ft", count: "", contiguous: false },
        },
        damage: {
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 5, denomination: 6, types: ["fire"] }),
            DDBEnricherData.basicDamagePart({ number: 5, denomination: 6, types: ["force"] }),
          ],
        },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Damage to Structures", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "Part of the explosion: each structure and mundane object in its cone that isn't worn or carried",
        range: { value: "", units: "self" },
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 10, denomination: 6, types: ["fire"] }),
          DDBEnricherData.basicDamagePart({ number: 10, denomination: 6, types: ["force"] }),
        ],
        noeffect: true,
        data: {
          duration: { value: "", units: "inst", special: "", override: true },
          // the objects in the explosion's cone, which the explosion already placed
          target: {
            override: true,
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
            affects: { count: "", type: "object", choice: false, special: "Each structure and unattended mundane object in the explosion's cone" },
            prompt: false,
          } as I5eActivity["target"],
        },
      }),
      itemFeature(EyeOfSunrise.LIGHT, {
        activationType: "bonus",
        condition: "Another bonus action extinguishes it: delete the light effect",
        duration: { value: "", units: "perm" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Eye of Sunrise: Light",
        activityMatch: EyeOfSunrise.LIGHT,
        options: { transfer: false, durationSeconds: null },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("10", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("20", 20, "token.light.dim"),
          DDBEnricherData.ChangeHelper.overrideChange("#ff3b1f", 20, "token.light.color"),
          DDBEnricherData.ChangeHelper.overrideChange("0.35", 20, "token.light.alpha"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      // the explosion's dawn use spent in Foundry survives a re-import
      retainUseSpent: true,
    };
  }

}
