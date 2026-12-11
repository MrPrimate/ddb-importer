import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRange } from "../data/ActivityShapes";

/**
 * Quick Change Ring (The Griffon's Saddlebag: Book Two): binding one suit of unworn light, medium or
 * heavy armor to the ring takes 1 hour (Bind Armor; a second suit breaks the first bond). An action
 * and the command word, touching the bound armor, shunt it into the ring (Store Armor), and speaking
 * it again dons the armor or drops it at your feet (Don Stored Armor). DDB's utility is replaced.
 */
export default class QuickChangeRing extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const store = itemFeature("Store Armor", {
      activationType: "action",
      condition: "While wearing the ring, speak its command word and touch the bound armor, even if you are wearing it, to shunt it into the ring. No effect on armor that magically prevents you from doffing it",
      range: activityRange({ units: "touch", value: "" }),
    });
    foundry.utils.setProperty(store, "build.targetOverride", {
      override: true,
      affects: { type: "object", count: "1", choice: false, special: "The suit of armor bound to the ring" },
      template: {},
    });
    return [
      itemFeature("Bind Armor", {
        activationType: "hour",
        condition: "Rest the ring on top of one set of unworn light, medium, or heavy armor to bind it to the ring's extradimensional space. Binding a second suit breaks the first bond, and that armor appears in an unoccupied space within 5 feet of the ring",
      }),
      store,
      itemFeature("Don Stored Armor", {
        activationType: "action",
        condition: "While wearing the ring with the bound armor inside it, speak the command word: you magically don the armor, or it appears at your feet (your choice; at your feet if you already wear armor). You can add a harmless sensory flourish",
      }),
    ];
  }

}
