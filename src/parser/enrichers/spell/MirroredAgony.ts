import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, descriptionPatch, targetPatch } from "../data/ActivityShapes";

/**
 * The triggering creature takes Psychic damage equal to the damage it dealt to the caster's ally,
 * half on a successful Wisdom save. The amount is not known to the activity, so the damage rolls 0
 * and the amount is entered as the situational bonus.
 */
export default class MirroredAgony extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The creature that damaged your ally",
          override: true,
        }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["psychic"], scalingMode: "none" }),
          ],
        }),
        description: descriptionPatch({
          chatFlavor: "Enter the damage the creature dealt to your ally as the situational bonus.",
        }),
      },
    };
  }

}
