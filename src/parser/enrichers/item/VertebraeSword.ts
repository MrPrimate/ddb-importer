import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";
import { activityRange, instantDuration } from "../data/ActivityShapes";

/**
 * Vertebrae Sword (Obojima: Tales from the Tall Grass): when you hit a creature with it, you can use
 * a Bonus Action to rake and twist it for an extra 1d8 Piercing damage, breaking off barbs; after 5
 * rakes it can't be used as a weapon. Rake spends one of the sword's 5 uses, which never come back.
 */
export default class VertebraeSword extends DDBEnricherData {

  static RAKE = "Rake";

  /**
   * The Bonus Action rake, spending one of the sword's uses.
   * @returns {IDDBAdditionalActivity} the damage activity
   */
  static rake(): IDDBAdditionalActivity {
    return itemActivity(VertebraeSword.RAKE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      noConsumeTargets: false,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "creature",
      targetCount: "1",
      data: {
        damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["piercing"] })] },
        range: activityRange({ units: "spec", value: "", special: "The creature you just hit" }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    }, {
      activationOverride: {
        type: "bonus",
        value: 1,
        condition: "After you hit a creature with the sword; once all 5 uses are spent it can't be used as a weapon",
      },
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [VertebraeSword.rake()];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "5");
  }

}
