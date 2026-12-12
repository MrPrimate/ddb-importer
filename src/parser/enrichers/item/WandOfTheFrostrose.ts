import DDBEnricherData from "../data/DDBEnricherData";
import { regionPlacer } from "../data/RegionBuilders";
import { activitySave, damagePatch, durationPatch, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The parser's save is a sculpture exploding, which happens when one is destroyed and costs no
 * charge, so it is reshaped into that 20-foot blast. Creating the sculptures spends up to 3
 * charges for one each, and the space each one occupies is icy difficult terrain for 1 minute, so
 * the template count follows the charges.
 */
export default class WandOfTheFrostrose extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Sculpture Explosion",
      targetType: "creature",
      activationType: "special",
      activationCondition: "A sculpture drops to 0 Hit Points; +1d8 Piercing for each further explosion that catches the creature",
      noConsumeTargets: true,
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, types: ["piercing"] }),
        DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["cold"] }),
      ],
      data: {
        save: activitySave({ ability: ["dex"], dc: "15" }),
        damage: damagePatch({ onSave: "half" }),
        target: targetPatch({
          type: "creature",
          template: templatePatch({ contiguous: false, type: "sphere", size: "20", units: "ft" }),
          override: true,
        }),
        range: specialRange("Centered on the sculpture"),
        duration: durationPatch({ units: "inst", value: "", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      regionPlacer("Create Ice Sculptures", {
        template: { type: "square", size: "5", count: "@scaling" },
        range: "60",
        activationCondition: "Each sculpture is a Medium object with AC 12 and 1 Hit Point",
        duration: durationPatch({ units: "minute", value: "1" }),
        consume: true,
        consumeScalingMax: "min(3, @item.uses.value)",
        behaviors: [
          DDBEnricherData.BehaviorHelper.difficultTerrain({ types: ["ice"] }),
        ],
      }),
    ];
  }

}
