import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { castFallbacks, dropCastFallbacks, itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Focus Breaker (The Griffon's Saddlebag: Book Two): a +1 maul (DDB's). A concentrating creature hit by
 * it makes its save to keep concentration with Disadvantage: an effect riding the attack, which AC5e
 * removes after that save (without AC5e, by hand); either lapses at the end of your turn. Once ever,
 * an action shatters the book on its head to dispel every spell and magical effect within 60 feet as
 * dispel magic at 5th level (spells of 6th level or higher are unaffected): a cast spending the item's
 * single use, which never returns.
 */
export default class FocusBreaker extends WeaponProperties {

  static SPELL = "Dispel Magic";
  static CONDITION = "Speak the command word and hold the maul aloft: the metal book on its head shatters, dispelling every spell and magical effect within 60 feet of you. Spells cast at 6th level or higher are unaffected. The book is gone for good";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks([{ spell: FocusBreaker.SPELL, charges: 1, condition: FocusBreaker.CONDITION }]),
      ...(shippedItemSpellNames(this).includes(FocusBreaker.SPELL) ? [] : [itemCast(FocusBreaker.SPELL, { charges: 1, level: 5 })]),
    ];
  }

  // WeaponProperties keeps effects off the attack; this one's rider is the point of the hit
  override get activity(): IDDBActivityData {
    return { noeffect: false };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Focus Breaker: Shaken Focus",
        activityTypesMatch: ["attack"],
        ac5eOnly: true,
        // AC5e removes the effect after that one save
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eChange("usesCount=1; 1", 20, "flags.automated-conditions-5e.concentration.disadvantage")],
        options: {
          transfer: false,
          // the save the hit forces comes at once; bounded so a rider on a creature not concentrating lapses
          durationSeconds: 6,
          expiry: "sourceEnd",
          description: "Disadvantage on the saving throw to maintain concentration against the maul's hit.",
        },
      },
      {
        name: "Focus Breaker: Shaken Focus",
        activityTypesMatch: ["attack"],
        ac5eNever: true,
        changes: [DDBEnricherData.ChangeHelper.concentrationRollModeChange(-1)],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceEnd",
          description: "Disadvantage on the saving throw to maintain concentration against the maul's hit. Remove this effect once that save is made.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: FocusBreaker.SPELL, charges: 1 }]);
    dropCastFallbacks(this, [FocusBreaker.SPELL]);
    setItemCastDetails(this.data, {
      [FocusBreaker.SPELL]: {
        level: 5,
        activation: { type: "action", value: 1, condition: FocusBreaker.CONDITION },
        range: { value: "", units: "self" },
        target: { affects: { type: "", count: "", choice: false, special: "Every spell and magical effect in the area" }, template: { type: "radius", size: "60", units: "ft", count: "", contiguous: false } } as Omit<I5eActivityTarget, "override">,
      },
    });
  }

}
