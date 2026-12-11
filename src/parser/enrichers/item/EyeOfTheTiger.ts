import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemHeal, itemProperty, itemUses } from "./_ItemActivities";
import { rarityValue } from "./_RarityTier";
import { activityRoll, consumptionPatch, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Eye of the Tiger (Heliana's Guide to Monster Hunting: Part 2): Arcane Interference is a reaction and
 * one of the ring's charges (5, Very Rare 6, all back at dawn) when you are targeted by, or save
 * against the area of, a spell of 2nd level or lower (Very Rare 5th): roll a d4. Backlash (1) is the
 * caster's DC 13 (16) Wisdom save for 1d6 force plus 1d6 per spell level, half on a success, and
 * Absorb (3) 1d6 plus 1d6 per spell level temporary hit points for 1 minute; both scale by the spell's
 * level (consumption scaling, spending no more charges): the scaling value is the spell's level plus
 * one, 1d6 for a cantrip. Diminish (2) and Unaffected (4) are described.
 * DDB's unsuffixed record reads as Uncommon.
 */
export default class EyeOfTheTiger extends DDBEnricherData {

  get recordName(): string {
    return this.ddbName;
  }

  /**
   * Steps of 1d6 for the spell's level, up to the highest level the ring unravels. dnd5e offers
   * scaling values 1 to max, so the value is the spell's level plus one, from 1d6 for a cantrip.
   */
  get spellLevelScaling(): Partial<I5eActivity> {
    const max = rarityValue(this.recordName, { uncommon: "3", "very rare": "6" });
    return { consumption: consumptionPatch({ targets: [], scaling: max }) } as Partial<I5eActivity>;
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const dc = rarityValue(this.recordName, { uncommon: "13", "very rare": "16" });
    const level = rarityValue(this.recordName, { uncommon: "2nd", "very rare": "5th" });
    const scaledD6 = DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["force"], scalingMode: "whole", scalingNumber: 1 });
    const backlash = itemProperty("Backlash", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["wis"], dc: dc },
      damageParts: [scaledD6],
      onSave: "half",
      condition: "Arcane Interference rolled a 1: the spell's caster saves. Scale to the spell's level plus one (1 for a cantrip)",
      range: specialRange("The spell's caster"),
      noeffect: true,
      // the 1 minute in the text is Absorb's
      data: { ...this.spellLevelScaling, duration: instantDuration() } as Partial<I5eActivity>,
    });
    const absorb = itemHeal("Absorb", DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["temphp"], scalingMode: "whole", scalingNumber: 1 }), {
      condition: "Arcane Interference rolled a 3: temporary hit points for 1 minute, then remove any left. Scale to the spell's level plus one (1 for a cantrip)",
      selfTarget: true,
      data: this.spellLevelScaling,
    });
    return [
      itemFeature("Arcane Interference", {
        activationType: "reaction",
        condition: `You are the target of a spell of ${level} level or lower, or make a saving throw against its area: roll on the table immediately before the spell's effect. 1, Backlash; 2, an attack roll the spell requires has Disadvantage, and you have Advantage on its saving throw; 3, Absorb; 4, you are unaffected by the spell`,
        charges: "1",
        roll: activityRoll({ formula: "1d4", name: "Interference" }),
      }),
      backlash,
      absorb,
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, rarityValue(this.recordName, { uncommon: "5", "very rare": "6" }), [{ period: "dawn", type: "recoverAll" }]);
  }

}
