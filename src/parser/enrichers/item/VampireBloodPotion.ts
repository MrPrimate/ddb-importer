import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, selfRange } from "../data/ActivityShapes";

/**
 * Vampire Blood Potion (Monsters of Drakkenheim): for 1 minute, Advantage on Strength, Dexterity
 * and Charisma attack rolls, ability checks and saving throws. DDB's parse kept the checks and saves
 * on an effect with no duration and dropped the attacks. The save that leaves you at 1 Hit Point
 * when damage would drop you to 0, and the early end on Radiant damage or sunlight, are by hand.
 */
export default class VampireBloodPotion extends DDBEnricherData {

  static DRINK = "Drink";

  static ABILITIES = ["str", "dex", "cha"];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: VampireBloodPotion.DRINK,
      targetType: "self",
      noTemplate: true,
      data: {
        range: selfRange(),
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Vampire Blood",
      activityMatch: VampireBloodPotion.DRINK,
      changes: VampireBloodPotion.ABILITIES.flatMap((ability) => [
        helper.advantageAbilityAttackChange(ability),
        helper.advantageAbilityCheckChange(ability),
        helper.advantageAbilitySaveChange(ability),
      ]),
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "For 1 minute you have Advantage on Strength, Dexterity and Charisma attack rolls, ability checks and saving throws. If damage that isn't Radiant or from a Critical Hit reduces you to 0 Hit Points, make a Constitution saving throw (DC 5 + half the damage taken): on a success you drop to 1 Hit Point instead and this effect ends. It also ends early if you take Radiant damage or enter sunlight.",
      },
    }];
  }

}
