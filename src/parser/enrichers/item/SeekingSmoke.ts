import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

/**
 * Seeking Smoke (Obojima: Tales from the Tall Grass): thrown at a creature you can see within 30 feet,
 * it forces a DC 12 Dexterity save or coats the target in smoke for 1 minute, giving it Disadvantage on
 * Dexterity (Stealth) checks to hide. Throw targets the creature (the parse had touch range), and a
 * failed save applies the coating: Disadvantage on every Stealth check, as hiding is what Stealth is
 * for, said in its description.
 */
export default class SeekingSmoke extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      activationType: "action",
      targetType: "creature",
      data: {
        range: feetRange("30"),
      } as Partial<I5eActivity>,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Coated in Smoke",
        changes: [DDBEnricherData.ChangeHelper.disadvantageSkillChange("ste")],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "A cloak of smoke: Disadvantage on Dexterity (Stealth) checks made to hide. Disable this effect for a Stealth check that is not to hide.",
        },
      },
    ];
  }

}
