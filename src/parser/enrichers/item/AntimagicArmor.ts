import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Antimagic Armor (The Book of Many Things), every armor record (the "Antimagic Armor" hint): Spell
 * Ward, a reaction giving Advantage on a saving throw against a spell, for the armor's use per dawn
 * (DDB's), and antimagic field cast from it with no components, once per dawn on the cast's own use.
 */
export default class AntimagicArmor extends DDBEnricherData {

  static SPELL = "Antimagic Field";

  static WARD = "Spell Ward";

  override get activity(): IDDBActivityData {
    return {
      name: AntimagicArmor.WARD,
      activationType: "reaction",
      activationCondition: "When you make a saving throw against a spell while wearing the armor: Advantage on it",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(AntimagicArmor.SPELL)
      ? []
      : [itemCast(AntimagicArmor.SPELL, { perPeriod: "dawn" })];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Antimagic Armor: Spell Ward",
      activityMatch: AntimagicArmor.WARD,
      changes: [helper.ruleAdvantageChange("save")],
      ac5eChanges: [helper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.save.advantage")],
      daeSpecialDurations: ["isSave"],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Advantage on this saving throw against a spell. Without AC5e or midi-qol, remove this effect after the save.",
      },
    }];
  }

  /** The cast, built or shipped, has its own use per dawn (the armor's use is Spell Ward's). */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: [AntimagicArmor.SPELL] });
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
