import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Rod of Endless Light (The Griffon's Saddlebag: Book Two): an action and its command word light it
 * (bright 20 feet, dim 20 more) for 1 hour or until an action speaks it again (Endless Light, DDB's
 * utility on you instead of a 20-foot area); a bonus action changes the light's colour (Shift Colour).
 */
export default class RodOfEndlessLight extends DDBEnricherData {

  static LIGHT = "Endless Light";

  override get activity(): IDDBActivityData {
    return {
      name: RodOfEndlessLight.LIGHT,
      activationType: "action",
      activationCondition: "While holding the rod, speak its command word. Speak it again with an action to end the light early (delete the effect)",
      overrideActivation: true,
      noTemplate: true,
      data: {
        range: selfRange(),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Shift Colour", {
        activationType: "bonus",
        condition: "While the light lasts and you hold the rod: mentally change the colour of the light (edit the effect's light colour)",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Rod of Endless Light: Light",
        activityMatch: RodOfEndlessLight.LIGHT,
        tokenChanges: [
          helper.upgradeChange(20, 20, "token.light.bright"),
          helper.upgradeChange(40, 20, "token.light.dim"),
        ],
        options: { transfer: false, durationSeconds: 3600, description: "Bright light in a 20-foot radius and dim light for an additional 20 feet." },
      },
    ];
  }

}
