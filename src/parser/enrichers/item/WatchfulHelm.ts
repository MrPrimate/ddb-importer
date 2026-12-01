import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, optinSkillAdvantage, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Watchful Helm (Candlekeep Mysteries): +1 AC and +5 passive Perception (DDB's modifiers), Advantage
 * on Perception checks that rely on sight (an AC5e opt-in; without AC5e, choose Advantage in the roll
 * dialog; DDB's restricted modifier builds nothing), awareness while asleep, and see invisibility
 * cast from it as a bonus action once per dawn.
 */
export default class WatchfulHelm extends DDBEnricherData {

  static SPELL = "See Invisibility";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(WatchfulHelm.SPELL)
      ? []
      : [itemCast(WatchfulHelm.SPELL, { charges: 1 })];
  }

  override get effects(): IDDBEffectHint[] {
    // only the AC5e opt-in: the roll-mode fallback would add dnd5e's +5 passive on top of DDB's
    return optinSkillAdvantage("Watchful Helm: Sight", "prc", "A Perception check that relies on sight", "Advantage on Wisdom (Perception) checks that rely on sight.")
      .filter((hint) => hint.ac5eOnly);
  }

  /** A shipped spell clears the item's uses; the cast spends this daily use. */
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  /** The cast, built or shipped, spends the daily use as a bonus action. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: WatchfulHelm.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, {
      [WatchfulHelm.SPELL]: { activation: { type: "bonus", value: 1, condition: "" } },
    });
  }

}
