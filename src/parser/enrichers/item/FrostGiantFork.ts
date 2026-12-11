import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity } from "./_ItemActivities";
import { specialRange, targetPatch } from "../data/ActivityShapes";

/**
 * Frost Giant Fork (The Griffon's Saddlebag: Book One): a +1 trident (DDB's bonus). Right after a melee
 * hit with it, a Bonus Action bites the same target: a melee attack with your Strength modifier and
 * Proficiency Bonus, not the trident's bonus, dealing 1d6 Piercing damage (Giant Bite, a flat attack
 * in place of DDB's restricted one). The curse's doubled hunger is left to the description.
 */
export default class FrostGiantFork extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      itemActivity("Giant Bite", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "bonus",
        requireMagic: true,
        data: {
          attack: {
            ability: "",
            bonus: "@abilities.str.mod + @prof",
            flat: true,
            type: { value: "melee", classification: "weapon" },
          },
          damage: {
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "@abilities.str.mod", type: "piercing" })],
          },
        } as Partial<I5eActivity>,
      }, {
        generateAttack: true,
        generateDamage: true,
        activationOverride: { type: "bonus", value: 1, condition: "Immediately after you hit a creature with a melee attack roll using the trident: bite the same target" },
        rangeOverride: specialRange("The creature you hit"),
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
