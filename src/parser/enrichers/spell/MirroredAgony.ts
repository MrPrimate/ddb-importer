import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The triggering creature takes Psychic damage equal to the damage it dealt to the caster's ally,
 * half on a successful Wisdom save. The amount is not known to the activity, so the damage rolls 0
 * and the amount is entered as the situational bonus.
 */
export default class MirroredAgony extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "The creature that damaged your ally" },
          template: {},
        },
        damage: {
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["psychic"], scalingMode: "none" }),
          ],
        },
        description: {
          chatFlavor: "Enter the damage the creature dealt to your ally as the situational bonus.",
        },
      },
    };
  }

}
