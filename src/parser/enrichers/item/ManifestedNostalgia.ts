import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Manifested Nostalgia (Obojima: Tales from the Tall Grass): for 4 hours you become your child self:
 * one size smaller (to a minimum of Small), and Strength and Dexterity become 10 unless already lower.
 * The scores are downgrades (DDB's effect upgraded them, raising scores below 10); the size is by hand.
 */
export default class ManifestedNostalgia extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "4" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Manifested Nostalgia",
        changes: [
          helper.downgradeChange("10", 20, "system.abilities.str.value"),
          helper.downgradeChange("10", 20, "system.abilities.dex.value"),
        ],
        options: {
          transfer: false,
          durationSeconds: 14400,
          description: "You are the child version of yourself: one size smaller (to a minimum of Small), and your Strength and Dexterity are 10 unless they were already lower.",
        },
      },
    ];
  }

}
