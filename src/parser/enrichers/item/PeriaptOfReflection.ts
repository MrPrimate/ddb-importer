import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Periapt of Reflection (The Griffon's Saddlebag: Book One): when you fail an Intelligence, Wisdom or
 * Charisma save, a Reaction rerolls it (Reflect). Curse: rolling a 1 on such a reroll curses you until
 * Remove Curse or similar magic, and while cursed each failed Intelligence, Wisdom or Charisma save
 * deals you 1d8 Psychic damage (Curse: Insecurity).
 */
export default class PeriaptOfReflection extends DDBEnricherData {

  static CURSE = "Curse: Insecurity";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Reflect",
      activationType: "reaction",
      activationCondition: "You fail an Intelligence, Wisdom or Charisma saving throw while wearing the necklace: reroll the save and use the new roll. A 1 on the reroll reveals the curse",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const curse = itemProperty(PeriaptOfReflection.CURSE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      condition: "While cursed, you fail an Intelligence, Wisdom or Charisma saving throw (including the roll that reveals the curse)",
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "psychic" })],
      selfTarget: true,
      noeffect: false,
      data: { duration: { value: "", units: "inst", special: "", override: true } },
    });
    // the curse persists even if you aren't wearing (or attuned to) the necklace
    foundry.utils.setProperty(curse, "overrides.data.visibility.requireMagic", false);
    return [curse];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Periapt of Reflection: Cursed",
      activityMatch: PeriaptOfReflection.CURSE,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Cursed until a Remove Curse spell or similar magic, even without the necklace: your reflection within 10 feet shows your deepest insecurities, and each failed Intelligence, Wisdom or Charisma save deals you 1d8 Psychic damage.",
      },
    }];
  }

}
