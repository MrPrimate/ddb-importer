import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Heliana's Fearsome Flourisher, the "Fearsome Flourisher: Flourish Enhancement" DDB action: after a
 * Flourish with a nunchaku whose Dexterity check did not fail, one creature in reach makes a Wisdom
 * save or is Frightened of you until the start of your next turn. The DC is 8 + Dexterity, plus
 * proficiency only when proficient in Intimidation: `floor` drops half proficiency and `min` caps
 * expertise at one bonus. The Frightened effect is built by the feat's enricher, which clears the
 * description's automatic one.
 */
export default class FearsomeFlourisherFlourishEnhancement extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "You take the Flourish special action with a nunchaku and don't fail its Dexterity check",
      targetType: "creature",
      targetCount: 1,
      data: {
        range: rangePatch({ units: "ft", value: 5, override: true }),
        save: {
          ability: ["wis"],
          dc: {
            calculation: "",
            formula: "8 + @abilities.dex.mod + min(1, floor(@skills.itm.value)) * @prof",
          },
        },
      },
    };
  }

}
