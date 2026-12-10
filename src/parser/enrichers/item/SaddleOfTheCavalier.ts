import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

/**
 * Saddle of the Cavalier: while you ride a mount in it, you can't be dismounted against your will
 * while conscious, and attack rolls against the mount have Disadvantage. The saddle's parsed
 * utility applies that Disadvantage to the mount as an AC5e / midi-qol grant, removed by hand when
 * the rider dismounts (nothing tracks mounting); the dismount protection stays text.
 */
export default class SaddleOfTheCavalier extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Saddle the Mount",
      activationType: "special",
      activationCondition: "When you mount a creature in this saddle; remove the effect when you dismount",
      targetType: "creature",
      targetCount: 1,
      data: {
        range: feetRange("5"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Saddled Mount",
        options: {
          transfer: false,
          description: "Attack rolls against this mount have Disadvantage while its rider sits in the Saddle of the Cavalier. Remove this effect when the rider dismounts.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all"),
        ],
      },
    ];
  }

}
