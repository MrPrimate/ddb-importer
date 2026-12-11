import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { feetRange, instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Wardancer's Spear (The Griffon's Saddlebag: Book Two): held in one hand it has the finesse
 * property, which DDB gives the weapon outright (a two-handed attack uses Strength). After taking the
 * Attack action and attacking with it one-handed, a bonus action makes another melee attack whose
 * damage adds no ability modifier unless it is negative (Bonus Attack: the one-handed 1d6, as dnd5e
 * adds the modifier only to a weapon's base damage), then you may move 10 feet without provoking
 * opportunity attacks.
 */
export default class WardancersSpear extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "Two-handed (versatile) attacks don't have the finesse property: use Strength",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Bonus Attack", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        data: {
          attack: { ability: "", bonus: "", flat: false, type: { value: "melee", classification: "weapon" } },
          damage: {
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "min(@mod, 0)", types: ["piercing"] })],
          },
          duration: instantDuration(),
        },
      }, {
        activationOverride: {
          type: "bonus",
          value: 1,
          condition: "When you take the Attack action and make a melee attack with the spear in one hand (roll it One-Handed). Afterwards you can move up to 10 feet, within your remaining movement, without provoking opportunity attacks",
        },
        rangeOverride: feetRange("5"),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: {},
          override: true,
        }) as IDDBActivityBuild["targetOverride"],
      }),
    ];
  }

}
