import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Sharp Mind (Obojima: Tales from the Tall Grass): for 8 hours a +2 bonus to Intelligence saving
 * throws and Resistance to Psychic damage (DDB's effect had the save bonus only); reading ten times
 * faster is flavour.
 */
export default class SharpMind extends DDBEnricherData {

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
        duration: activityDuration({ units: "hour", value: "8" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Sharp Mind",
        changes: [
          helper.unsignedAddChange("2", 20, "system.abilities.int.save.roll.bonus"),
          helper.damageResistanceChange("psychic"),
        ],
        options: { transfer: false, durationSeconds: 28800, description: "+2 to Intelligence saving throws and Resistance to Psychic damage. You read 10 times faster than normal." },
      },
    ];
  }

}
