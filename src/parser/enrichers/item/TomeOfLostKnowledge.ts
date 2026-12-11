import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature, itemProperty } from "./_ItemActivities";
import { instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Tome of Lost Knowledge (The Griffon's Saddlebag: Book Two), a spellbook and arcane focus for a
 * wizard attuned to it. Absorb Knowledge: your reaction to a creature within 60 feet casting a spell
 * of 1st level or higher is an Intelligence (Arcana) check, DC 10 + the spell's level, copying it on a
 * success; its use returns after as many days as the spell's level (by hand). Shift Knowledge swaps
 * up to 3 prepared spells when you finish a short rest, and Unknown Knowledge (an action) grants a
 * skill or tool proficiency until dawn, each once per dawn. The curse deals psychic damage equal to
 * the level of each spell you prepare from another spellbook (Curse: Another Spellbook, scaled to it).
 */
export default class TomeOfLostKnowledge extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const absorb = itemCheck("Absorb Knowledge", {
      ability: "int",
      skill: "arc",
      dc: "",
      self: true,
      activationType: "reaction",
      condition: "A creature you can see within 60 feet of you casts a spell of 1st level or higher while you hold the book: the DC is 10 + the spell's level, and on a success the spell is added to the book. Usable again after a number of days equal to the spell's level",
    });
    // no recovery period: the days to wait depend on the spell copied
    foundry.utils.setProperty(absorb, "overrides.data.uses", { spent: 0, max: "1", recovery: [] });
    foundry.utils.setProperty(absorb, "overrides.addActivityConsume", true);
    foundry.utils.setProperty(absorb, "overrides.noConsumeTargets", false);

    const curse = itemProperty("Curse: Another Spellbook", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      selfTarget: true,
      condition: "Each time you prepare a spell from another spellbook while cursed: scale to the spell's level",
      damageParts: [DDBEnricherData.basicDamagePart({ bonus: "1", types: ["psychic"], scalingMode: "whole", scalingFormula: "1" })],
      noeffect: true,
      data: { duration: instantDuration() },
    });
    foundry.utils.setProperty(curse, "overrides.addConsumptionScalingMax", "9");

    return [
      absorb,
      itemFeature("Shift Knowledge", {
        activationType: "shortRest",
        condition: "You finish a short rest while using the book as your spellbook: replace up to 3 spells from your prepared list",
        period: "dawn",
      }),
      itemFeature("Unknown Knowledge", {
        activationType: "action",
        condition: "While holding the book: gain proficiency in one skill or tool of your choice, or double your proficiency bonus for ability checks with it if you're already proficient",
        period: "dawn",
        duration: { value: "", units: "spec", special: "Until the next dawn" },
      }),
      curse,
    ];
  }

  override get override(): IDDBOverrideData {
    // each property has its own use; a re-import keeps the spent ones
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

}
