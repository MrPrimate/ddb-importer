import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";

/**
 * Bigby Presents: Glory of the Giants Vigor of the Hill Giant. DDB's two actions, routed here by
 * name, both spent a Hit Die, which neither benefit costs. Bulwark is a free reaction. Iron Stomach
 * adds your Constitution modifier + Proficiency Bonus to the Hit Point Dice you spend while eating
 * on a Short Rest, so it is a free heal of that amount, used alongside the rest.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class VigorOfTheHillGiant extends Generic {

  static BULWARK = "Vigor of the Hill Giant: Bulwark";

  static IRON_STOMACH = "Vigor of the Hill Giant: Iron Stomach";

  override get type(): IDDBActivityType | null {
    if (this.name === VigorOfTheHillGiant.IRON_STOMACH) return DDBEnricherData.ACTIVITY_TYPES.HEAL;
    return null;
  }

  override get activity(): IDDBActivityData | null {
    if (this.name === VigorOfTheHillGiant.BULWARK) {
      return {
        name: VigorOfTheHillGiant.BULWARK,
        activationType: "reaction",
        activationCondition: "An effect would move you at least 5 feet or give you the Prone condition",
        targetType: "self",
        noConsumeTargets: true,
      };
    }
    if (this.name === VigorOfTheHillGiant.IRON_STOMACH) {
      return {
        name: VigorOfTheHillGiant.IRON_STOMACH,
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activationType: "special",
        activationCondition: "You eat food as part of a Short Rest and spend Hit Point Dice to regain Hit Points",
        targetType: "self",
        rangeSelf: true,
        noConsumeTargets: true,
        data: {
          healing: DDBEnricherData.basicDamagePart({ customFormula: "@abilities.con.mod + @prof", types: ["healing"], scalingMode: "none" }),
        },
      };
    }
    return null;
  }

}
