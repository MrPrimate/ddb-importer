import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemProperty, itemUses } from "./_ItemActivities";
import { instantDuration, limitedUses, specialDuration, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Withered Hand (The Crooked Moon Part One), whose +1 to spell attack rolls and save DCs DDB's
 * effect carries.
 *
 * - Withering Grasp: enchants your Unarmed Strike with a 30-foot reach and Necrotic damage instead
 *   of Bludgeoning, for strikes made with the jinx threads; grappling a creature no more than one
 *   size larger with them (escape DC by your spellcasting ability or Charisma) is by hand.
 * - Withering Curse: each use lowers your Hit Point maximum by 1, at most once per Long Rest, and
 *   it isn't regained on the rest. dnd5e's "maximum" damage lowers the temporary maximum, which a
 *   Long Rest clears, so the item's uses count the points lost (no recovery) and Withering Curse:
 *   After a Long Rest takes them all off again when you finish one. dnd5e has no counter on the
 *   actor an applied effect could add to, so the count goes with the hand to a new bearer.
 */
export default class WitheredHand extends DDBEnricherData {

  static GRASP = "Withering Grasp";

  static CURSE = "Withering Curse";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(WitheredHand.GRASP, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "Enchant your Unarmed Strike while you hold or wear the hand. Each use triggers Withering Curse",
        data: {
          duration: specialDuration("While you hold or wear the hand"),
          restrictions: weaponRestrictions({ allowMagical: true }),
        },
      }),
      itemProperty(WitheredHand.CURSE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "1", types: ["maximum"] })],
        condition: "You use Withering Grasp, unless your Hit Point maximum has already decreased since your last Long Rest. The item's uses count the Hit Points lost",
        selfTarget: true,
        charges: "1",
        uses: limitedUses({ max: "1", period: "lr" }),
        noeffect: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
      itemProperty(`${WitheredHand.CURSE}: After a Long Rest`, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "@item.uses.spent", types: ["maximum"] })],
        activationType: "longRest",
        condition: "When you finish a Long Rest, which restores your Hit Point maximum: lose again every point Withering Curse has taken. The count is the hand's: a new bearer resets its uses, and a former bearer keeps the loss by hand",
        selfTarget: true,
        noeffect: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    // a counter of the Hit Points lost, which nothing recovers
    return { ...itemUses(this, "99"), retainActivityUseSpent: true };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        type: "enchant",
        name: WitheredHand.GRASP,
        activityMatch: WitheredHand.GRASP,
        changes: [
          helper.overrideChange(`{} (${WitheredHand.GRASP})`, 20, "name"),
          helper.overrideChange("30", 20, "system.range.reach"),
          helper.overrideChange("necrotic", 30, "system.damage.base.types"),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Your Unarmed Strike reaches 30 feet with threads of magenta jinx magic and deals Necrotic damage instead of Bludgeoning damage. On a hit against a creature no more than one size larger than you, you can give it the Grappled condition (escape DC using your spellcasting ability or Charisma in place of Strength), which ends if you use the threads against a different target.",
        },
      },
    ];
  }

}
