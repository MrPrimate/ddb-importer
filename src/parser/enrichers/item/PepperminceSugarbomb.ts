import DDBEnricherData from "../data/DDBEnricherData";
import { upsetStomachEffect, upsetStomachSave } from "./_Sugarbomb";
import { activityDuration, damagePatch } from "../data/ActivityShapes";

/**
 * Peppermince Sugarbomb (The Griffon's Saddlebag: Book One): a Bonus Action crunches it, dealing you
 * 1d6 Piercing damage (Crunch, in place of DDB's save) and for 1 minute your weapon and Unarmed Strike
 * hits that deal Piercing or Slashing damage deal an extra 2 damage (a damage rule). Eating one
 * under another sugarbomb risks Upset Stomach.
 */
export default class PepperminceSugarbomb extends DDBEnricherData {

  static CRUNCH = "Crunch";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: PepperminceSugarbomb.CRUNCH,
      activationType: "bonus",
      activationCondition: "While the sugarbomb dissolves in your mouth (up to 1 hour), crunch it into painful shards",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: {
        damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "piercing" })] }),
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [upsetStomachSave()];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Peppermince Sugarbomb: Sharpened",
        activityMatch: PepperminceSugarbomb.CRUNCH,
        changes: [helper.ruleBonusChange("damage", "2", {
          conditions: [
            { o: "OR", v: [helper.WEAPON_ATTACK_FILTER, helper.UNARMED_FILTER] },
            { k: "roll.damage.type", o: "in", v: ["piercing", "slashing"] },
          ],
        })],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Hits with a weapon or an Unarmed Strike that deal Piercing or Slashing damage deal an extra 2 damage.",
        },
      },
      upsetStomachEffect("Peppermince Sugarbomb"),
    ];
  }

  // eating takes one from the stack rather than an item use
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
