import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Rod of Retribution (Explorer's Guide to Wildemount): when a creature you can see within 60 feet
 * damages you while you hold the rod, your reaction and 1 of its 3 charges force a DC 13 Dexterity
 * save, 2d10 lightning damage on a failure and half on a success.
 */
export default class RodOfRetribution extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Retribution",
      activationType: "reaction",
      activationCondition: "A creature you can see within 60 feet damages you while you hold the rod",
      data: {
        damage: damagePatch({ onSave: "half" }),
      },
    };
  }

}
