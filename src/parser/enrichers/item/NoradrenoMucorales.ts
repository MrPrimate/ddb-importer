import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub, itemProperty } from "./_ItemActivities";
import { activityDuration, specialDuration } from "../data/ActivityShapes";

/**
 * Noradreno Mucorales (Heliana's Guide to Monster Hunting: Part 1): eating the mushroom (an action,
 * one from the stack) gives you haste for 1 minute, a Hasted effect with the spell's benefits. At the start
 * of each of your turns while hasted, a DC 15 Constitution save (Wave of Lethargy) or you can't move
 * or take actions until the start of your next turn. It loses its potency an hour after picking (by
 * hand). DDB's parse made the save the eating.
 */
export default class NoradrenoMucorales extends DDBEnricherData {

  static EAT = "Eat";

  static LETHARGY = "Wave of Lethargy";

  override get documentStub(): IDDBDocumentStub {
    return consumableStub("food");
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: NoradrenoMucorales.EAT,
      activationType: "action",
      activationCondition: "Within an hour of the mushroom being picked",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: activityDuration({ units: "minute", value: "1" }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(NoradrenoMucorales.LETHARGY, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "15" },
        condition: "The start of each of your turns while the mushroom's haste lasts",
        selfTarget: true,
        data: { duration: specialDuration("Until the start of your next turn") },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Hasted",
        activityMatch: NoradrenoMucorales.EAT,
        options: {
          transfer: false,
          description: "As the haste spell: +2 AC, Advantage on Dexterity saving throws, doubled speed and an additional action each turn. At the start of each of your turns, make the Wave of Lethargy save.",
        },
        changes: [
          helper.signedAddChange("2", 20, "system.attributes.ac.bonus"),
          helper.movementMultiplierChange("2", 30),
          helper.advantageAbilitySaveChange("dex"),
        ],
      },
      {
        name: "Lethargic",
        activityMatch: NoradrenoMucorales.LETHARGY,
        statuses: ["Incapacitated"],
        options: { transfer: false, durationSeconds: null, expiry: "turnStart", description: "You can't move or take actions until the start of your next turn." },
        changes: [helper.movementMultiplierChange("0", 20)],
      },
    ];
  }

  // eating spends one from the stack, kept at quantity 0 so the Wave of Lethargy save outlive the last mushroom
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
