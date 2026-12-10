import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Grandma's Turnip Soup (Obojima: Tales from the Tall Grass): drunk during a Short Rest, you roll
 * 1d4 Hit Dice, adding your Constitution modifier to each, and regain that many Hit Points without
 * expending them. One roll can't give both the number of dice and a Constitution bonus per die, so
 * the d4 is rolled by hand and picked as the scaling level (a heal has no roll of its own); the dice
 * are your largest Hit Die.
 */
export default class GrandmasTurnipSoup extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationCondition: "During a Short Rest: roll 1d4 yourself and pick the result as the level. The dice are your largest Hit Die (with mixed Hit Dice, roll the ones you choose by hand), and none are expended",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      addConsumptionScalingMax: "4",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: "(@scaling)d@attributes.hd.largestFace + @scaling * @abilities.con.mod",
          types: ["healing"],
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
