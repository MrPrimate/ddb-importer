import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration, damagePatch } from "../data/ActivityShapes";

/**
 * Amanita Rotgut (Heliana's Guide to Monster Hunting: Part 2): eating the mushroom (an action, its one
 * use) deals you 2d6 poison damage and poisons you for 1 minute. When the minute elapses, Hardened
 * gives poison Resistance and immunity to the Poisoned condition for 1 hour. DDB granted those two
 * as passive effects of carrying the mushroom; they are only Hardened's.
 */
export default class AmanitaRotgut extends DDBEnricherData {

  static EAT = "Eat";

  static HARDENED = "Hardened";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: AmanitaRotgut.EAT,
      activationType: "action",
      activationCondition: "Within an hour of the mushroom being picked",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
        damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["poison"] })] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(AmanitaRotgut.HARDENED, {
        condition: "The minute of the mushroom's poison elapses",
        duration: activityDuration({ units: "hour", value: "1" }),
        effects: true,
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Poisoned",
        activityMatch: AmanitaRotgut.EAT,
        statuses: ["Poisoned"],
        options: { transfer: false, durationSeconds: 60, expiry: null },
      },
      {
        name: "Amanita Rotgut: Hardened",
        activityMatch: AmanitaRotgut.HARDENED,
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Resistance to poison damage and immunity to the Poisoned condition." },
        changes: [
          helper.damageResistanceChange("poison"),
          helper.conditionImmunityChange("poisoned"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
