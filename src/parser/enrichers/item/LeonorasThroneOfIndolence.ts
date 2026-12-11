import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Leonora's Throne of Indolence (Valda's Spire of Secrets: Player Pack): a Magic action and the
 * command word make the throne hover and fly beneath you (Fly Speed 50, hover) until you speak it
 * again; a second command word casts unseen servant at will; a third, once per dawn, conjures a meal
 * and four bottles of wine (the item's one use).
 */
export default class LeonorasThroneOfIndolence extends DDBEnricherData {

  static FLY = "Take Flight";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: LeonorasThroneOfIndolence.FLY,
      activationType: "action",
      activationCondition: "Sit in the throne and speak its command word: it hovers beneath you and flies, carrying up to 400 pounds, until you speak the command word again",
      overrideActivation: true,
      noConsumeTargets: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        duration: specialDuration("Until you speak the command word again"),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Conjure a Feast", {
        activationType: "action",
        charges: "1",
        condition: "Speak the third command word: up to 10 pounds of food of your choice and up to four bottles of wine appear. Only you can partake; in another creature's mouth it becomes stale and sickening",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Leonora's Throne: Flying",
        activityMatch: LeonorasThroneOfIndolence.FLY,
        changes: [
          helper.upgradeChange("50", 20, "system.attributes.movement.speeds.fly"),
          helper.overrideChange("true", 20, "system.attributes.movement.hover"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "You sit in the flying throne: a Fly Speed of 50 feet and you can hover. It stops when you speak the command word again.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

  override async cleanup(): Promise<void> {
    // the dawn limit is the feast's; the servant has none
    setItemCastUses(this.data, { unlimited: ["Unseen Servant"] });
    setItemCastDetails(this.data, {
      "Unseen Servant": {
        activation: actionActivation("Speak the throne's second command word. The servant can also conjure a spectral trumpet to announce your arrival"),
      },
    });
  }

}
