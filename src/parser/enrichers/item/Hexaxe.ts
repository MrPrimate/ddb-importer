import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, offMidiHitPath, weaponStrike } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Hexaxe (The Griffon's Saddlebag: Book One): a magic handaxe whose +1 to attack and damage rolls the
 * text limits to creatures under a Warlock spell of yours that needs Concentration, so DDB's
 * unconditional +1 moves onto an attack of its own against them (Hexed Strike). 3 charges back at dusk (DDB's):
 * forced to make a Constitution save to keep Concentration on a Warlock spell while holding it, a
 * Reaction and a charge add your Charisma modifier, minimum +1, to the save (Hold the Hex, in place of
 * DDB's always-on Concentration bonus).
 */
export default class Hexaxe extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const strike = weaponStrike("Hexed Strike", {
      parts: [DDBEnricherData.basicDamagePart({ customFormula: "1", types: ["slashing"] })],
      condition: "Attack a creature under a Warlock spell of yours that requires Concentration: +1 to the attack and damage rolls",
      requireMagic: true,
    });
    foundry.utils.setProperty(strike, "overrides.data.attack.bonus", "1");
    return [
      strike,
      offMidiHitPath(itemFeature("Hold the Hex", {
        activationType: "reaction",
        condition: "You make a Constitution saving throw to maintain Concentration on a Warlock spell while holding the axe: add the roll to the save",
        charges: "1",
        roll: activityRoll({ formula: "max(1, @abilities.cha.mod)", name: "Concentration Bonus" }),
      })),
    ];
  }

  override get override(): IDDBOverrideData {
    if (this.stopDefaultActivity) return {};
    return { data: { system: { magicalBonus: null } } };
  }

  // DDB's only effect is the always-on Concentration bonus Hold the Hex replaces
  override get clearAutoEffects(): boolean {
    return true;
  }

}
