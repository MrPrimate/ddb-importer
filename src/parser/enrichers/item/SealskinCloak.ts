import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { actionActivation, attackPatch, damagePatch, feetRange, instantDuration, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Sealskin Cloak (Book of Ebon Tides): as an action, assume the form of a seal, with AC 12, a swimming
 * speed of 40 feet and its bite (the parsed 1d8 piercing), keeping your own ability scores, hit points
 * and saving throws. Seals are not in the SRD, so the form is an applied effect and the bite an attack.
 */
export default class SealskinCloak extends DDBEnricherData {

  static FORM = "Assume Seal Form";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: SealskinCloak.FORM,
      activationType: "action",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you return to your normal form"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Seal Bite", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        requireMagic: true,
        data: {
          attack: attackPatch({ ability: "str", type: "melee", classification: "weapon" }),
          damage: damagePatch({
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "@mod", types: ["piercing"] })],
          }),
          duration: instantDuration(),
        },
      }, {
        activationOverride: actionActivation("While in seal form"),
        rangeOverride: feetRange("5"),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: templatePatch(),
          override: true,
        }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Sealskin Cloak: Seal Form",
        activityMatch: SealskinCloak.FORM,
        options: {
          transfer: false,
          description: "You are a seal: AC 12, a swimming speed of 40 feet and a bite attack, keeping your own ability scores, hit points and saving throws.",
        },
        changes: [
          helper.acOverrideChange("12"),
          helper.upgradeChange("40", 20, "system.attributes.movement.speeds.swim"),
        ],
      },
    ];
  }

}
