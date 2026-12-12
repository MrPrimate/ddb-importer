import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, activitySave, damagePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Flood Pauldron (The Griffon's Saddlebag: Book Two): water breathing (text) and a 30-foot swimming
 * speed (DDB's). Once per dawn an action turns its illusory cape real: a 10-foot-radius, 20-foot-high
 * cylinder of water centered on you that moves with you, lasting up to 10 minutes with concentration
 * (ending if you leave it). Each other creature in it when it appears makes a DC 13 Strength save:
 * 4d6 bludgeoning and pushed to the nearest unoccupied space outside it on a failure, half and not
 * pushed on a success.
 */
export default class FloodPauldron extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Flooding Torrent",
      activationType: "action",
      activationCondition: "Speak the command word: the cylinder of water moves with you, centered on the ground beneath you, and ends if you leave it. A creature that fails is pushed to the nearest unoccupied space outside the cylinder",
      overrideActivation: true,
      rangeSelf: true,
      data: {
        save: activitySave({ ability: ["str"], dc: "13" }),
        damage: damagePatch({
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["bludgeoning"] })],
        }),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature other than you in the cylinder",
          template: templatePatch({ count: "", contiguous: false, type: "cylinder", size: "10", height: "20", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "minute", value: "10", concentration: true }),
      },
    };
  }

}
