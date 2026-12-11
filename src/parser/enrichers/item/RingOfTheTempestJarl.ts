import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import JarlpactRing from "./_JarlpactRing";
import { activityDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ring of the Tempest Jarl (Northlands Worldbook): Resistance to Cold, Lightning and Thunder damage.
 * Storm Strike (2 charges), when you deal damage with a melee attack: 8d6 Lightning and Blinded until
 * the start of your next turn (the parse spent 1 charge and linked the Blinded effect to every
 * activity, Jump included). Windborne Leap is DDB's Jump cast (1 charge), on yourself only.
 */
export default class RingOfTheTempestJarl extends JarlpactRing {

  static STRIKE = "Storm Strike";

  override get activity(): IDDBActivityData {
    return {
      name: RingOfTheTempestJarl.STRIKE,
      activationType: "special",
      activationCondition: "You deal damage to a creature with a melee attack",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "2",
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: specialRange("The creature you damaged"),
        duration: activityDuration({ units: "round", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get ringEffects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ring of the Tempest Jarl",
        changes: ["cold", "lightning", "thunder"].map((type) => helper.damageResistanceChange(type)),
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Resistance to Cold, Lightning and Thunder damage." },
      },
      {
        name: "Storm Strike: Blinded",
        activityMatch: RingOfTheTempestJarl.STRIKE,
        statuses: ["Blinded"],
        options: { transfer: false, durationSeconds: 6, expiry: "sourceStart", description: "Blinded by the Storm Strike until the start of the ring wearer's next turn." },
      },
    ];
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
