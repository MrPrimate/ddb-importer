import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityDuration, limitedUses, targetPatch, templatePatch, touchRange } from "../data/ActivityShapes";

/**
 * Avian Circlet (The Griffon's Saddlebag: Book One): casts animal messenger and speak with animals
 * at will (DDB's casts), which don't affect a creature without a Fly
 * Speed. Once per dawn (its own use), a Magic action touching a willing Beast with a Fly Speed lets
 * you see through its eyes, with its special visual senses, for 1 minute (Share Senses).
 */
export default class AvianCirclet extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Share Senses",
      activationType: "action",
      activationCondition: "Touch a willing Beast with a Fly Speed: see through its eyes as well as your own, with any special visual senses it has. End it early at any time (no action required)",
      overrideActivation: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        uses: limitedUses({ max: "1", period: "dawn" }),
        range: touchRange(),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A willing Beast with a Fly Speed",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  static SPELLS = ["Animal Messenger", "Speak with Animals"];

  static CAST_CONDITION = "It doesn't affect a creature without a Fly Speed";

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, Object.fromEntries(AvianCirclet.SPELLS.map((spell) => [spell, {
      activation: actionActivation(AvianCirclet.CAST_CONDITION),
    }])));
  }
}
