import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Retaliating Shield of Ink (The Griffon's Saddlebag: Book One): when a Large or smaller creature within
 * 5 feet misses you, a Reaction sprays ink: a Dexterity save or Blinded until the start of its next
 * turn. The DC is 13 filled with squid ink (Spray Ink, DDB's save given its DC) or 10 with common ink
 * (Spray Ink: Common Ink). Three sprays per filling (item uses, refilled by hand over 1 minute).
 */
export default class RetaliatingShieldOfInk extends DDBEnricherData {

  static SPRAY = "Spray Ink";

  static COMMON = "Spray Ink: Common Ink";

  static CONDITION = "A Large or smaller creature within 5 feet of you misses you with an attack roll";

  static NOTES = "Refilling the shield takes 1 minute. Apply Blinded only on a failure";

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: RetaliatingShieldOfInk.SPRAY,
      activationType: "reaction",
      activationCondition: `${RetaliatingShieldOfInk.CONDITION}. The shield is filled with squid ink. ${RetaliatingShieldOfInk.NOTES}`,
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        save: { ability: ["dex"], dc: { calculation: "", formula: "13" } },
        duration: activityDuration({ units: "round", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(RetaliatingShieldOfInk.COMMON, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "reaction",
        condition: `${RetaliatingShieldOfInk.CONDITION}. The shield is filled with common ink. ${RetaliatingShieldOfInk.NOTES}`,
        save: { ability: ["dex"], formula: "10" },
        range: { value: "5", units: "ft" },
        charges: "1",
        data: { duration: activityDuration({ units: "round", value: "1" }) },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Retaliating Shield of Ink: Blinded",
      activitiesMatch: [RetaliatingShieldOfInk.SPRAY, RetaliatingShieldOfInk.COMMON],
      statuses: ["Blinded"],
      options: {
        transfer: false,
        durationSeconds: 6,
        expiry: "targetStart",
        description: "Blinded by sprayed ink until the start of your next turn.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

}
