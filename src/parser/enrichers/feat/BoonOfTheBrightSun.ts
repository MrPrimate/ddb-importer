import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, durationPatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class BoonOfTheBrightSun extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Daylight Presence",
      activationType: "bonus",
      data: {
        duration: durationPatch({ units: "perm", override: true }),
        // the light is on you; the area marks where it dispels spell Darkness
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "30", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  // the 10 temporary hit points land at the start of each of your turns while the light is active
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Fortifying Light", type: DDBEnricherData.ACTIVITY_TYPES.HEAL },
        build: {
          generateActivation: true,
          activationOverride: activityActivation({ type: "turnStart", condition: "While Daylight Presence is active" }),
          generateConsumption: false,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "10", types: ["temphp"] }),
          generateRange: true,
          rangeOverride: rangePatch({ units: "self" }),
          generateTarget: true,
          targetOverride: targetPatch({
            type: "ally",
            choice: true,
            template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "30", units: "ft" }),
          }),
          noeffect: true,
        },
      },
    ];
  }

  // a 30-foot Emanation of Bright Light that is sunlight
  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Daylight Presence",
        activityMatch: "Daylight Presence",
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "token.light.dim"),
          DDBEnricherData.ChangeHelper.overrideChange("#fff4d6", 20, "token.light.color"),
          DDBEnricherData.ChangeHelper.overrideChange("0.25", 20, "token.light.alpha"),
        ],
      },
    ];
  }

}
