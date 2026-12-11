import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Toadstone (The Griffon's Saddlebag: Book One): a cursed necklace giving a Swim Speed equal to your
 * Speed (DDB's effect) and the ability to hold your breath for up to 1 hour (Hold Your Breath). It casts
 * jump on yourself only, once per dusk (DDB's cast on the item's use). The curse is roleplay only.
 */
export default class Toadstone extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Hold Your Breath",
      activationType: "special",
      activationCondition: "While wearing the necklace, you can hold your breath for up to 1 hour",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Jump: {
        range: { value: "", units: "self" },
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }),
      },
    });
  }

}
