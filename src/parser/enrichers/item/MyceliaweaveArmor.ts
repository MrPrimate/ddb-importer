import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemHeal } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Myceliaweave Armor (The Griffon's Saddlebag: Book Two): one record per armor (hide, leather, studded
 * leather) and DDB's root. DDB's +2 Constitution (max 20). Whenever a spell or magical effect heals
 * you, you also gain temporary hit points equal to half the hit points regained, 15 at most (Fungal
 * Bloom, entered as the situational bonus), with necrotic resistance while they last. Cursed: you
 * can't doff it, and when your attunement ends your Constitution drops by 2 for 2d6 + 6 days or until
 * you attune to it again (Fungal Withdrawal).
 */
export default class MyceliaweaveArmor extends DDBEnricherData {

  static BLOOM = "Fungal Bloom";

  static WITHDRAWAL = "Fungal Withdrawal";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const withdrawal = itemFeature(MyceliaweaveArmor.WITHDRAWAL, {
      condition: "Your attunement to the armor ends: your Constitution score is reduced by 2 (to a minimum of 1) until the rolled number of days pass or you attune to the armor again",
      roll: { formula: "2d6 + 6", name: "Days" },
      duration: { value: "", units: "spec", special: "2d6 + 6 days, or until you attune to the armor again" },
      effects: true,
    });
    // used once attunement has ended, which the attunement default would hide it from
    foundry.utils.setProperty(withdrawal, "overrides.data.visibility.requireMagic", false);
    return [
      // the amount is half of what the healing restored, which only the roll that healed you knows
      itemHeal(MyceliaweaveArmor.BLOOM, DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["temphp"] }), {
        condition: "A spell or magical effect causes you to regain hit points: gain temporary hit points equal to half the hit points regained, up to 15 (enter them as the situational bonus)",
        selfTarget: true,
        noeffect: false,
        data: { duration: specialDuration("While you have these temporary hit points") },
      }),
      withdrawal,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Myceliaweave Armor: Fungal Bloom",
        activityMatch: MyceliaweaveArmor.BLOOM,
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("necrotic")],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Resistance to necrotic damage while you have the armor's temporary hit points. Remove this effect when they are gone.",
        },
      },
      {
        name: "Myceliaweave Armor: Fungal Withdrawal",
        activityMatch: MyceliaweaveArmor.WITHDRAWAL,
        changes: [DDBEnricherData.ChangeHelper.clampedSubtractChange("2", 1, 2, "system.abilities.con.value")],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Your Constitution score is reduced by 2 (to a minimum of 1) for 2d6 + 6 days, or until you attune to the myceliaweave armor again.",
        },
      },
    ];
  }

}
