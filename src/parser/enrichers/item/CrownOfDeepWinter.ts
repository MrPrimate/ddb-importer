import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityTarget, activityTemplate, damagePatch, instantDuration, selfRange } from "../data/ActivityShapes";

/**
 * Crown of Deep Winter (The Griffon's Saddlebag: Book One): Resistance to cold damage (DDB's). Once per
 * dawn it casts fire shield, chill shield only (DDB's cast). Frozen Burst: when a creature within 5
 * feet that you can see hits you with an attack roll, a reaction bursts icicles: every other creature
 * within 5 feet makes a DC 16 Dexterity save, 2d8 cold, half on a success, once per Short or Long Rest
 * (DDB's use).
 */
export default class CrownOfDeepWinter extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Frozen Burst",
      activationType: "reaction",
      activationCondition: "A creature within 5 feet of you that you can see hits you with an attack roll",
      overrideActivation: true,
      data: {
        range: selfRange(),
        target: activityTarget({
          type: "creature",
          special: "Every other creature within 5 feet of you",
          template: activityTemplate({ type: "radius", size: "5" }),
        }),
        duration: instantDuration(),
        damage: damagePatch({ onSave: "half" }),
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Fire Shield": { activation: actionActivation("The chill shield only") },
    });
  }
}
