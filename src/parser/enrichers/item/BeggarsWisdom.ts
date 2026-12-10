import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Beggar's Wisdom (Frontiers of Eberron: Quickstone): as a Magic action you add 1d4 to your next
 * ability check within a minute, once per dawn (from any copy of the book). DDB's parse had no use
 * and no effect. With AC5e the bonus is spent by one ability check (`once`, which deletes the
 * effect); without it, a midi-qol special duration ends it after one check, or it is removed by
 * hand.
 */
export default class BeggarsWisdom extends DDBEnricherData {

  static ASK = "Seek Wisdom";

  override get activity(): IDDBActivityData {
    return {
      name: BeggarsWisdom.ASK,
      addItemConsume: true,
      activationCondition: "Declare your desire for assistance with a particular task",
      overrideActivation: true,
      data: { duration: activityDuration({ units: "minute", value: "1" }) } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Beggar's Wisdom";
    const description = "Add 1d4 to the next ability check you make within the minute. A quick Initiative roll skips AC5e's check bonus: roll Initiative through its dialog, or add the d4 and remove this effect by hand.";
    return [
      {
        name,
        activityMatch: BeggarsWisdom.ASK,
        ac5eOnly: true,
        options: { transfer: false, durationSeconds: 60, description },
        ac5eChanges: [helper.ac5eChange(`bonus=1d4; once; name=${name}`, 20, "flags.automated-conditions-5e.check.bonus")],
      },
      {
        name,
        activityMatch: BeggarsWisdom.ASK,
        ac5eNever: true,
        // midi-qol registers these triggers; with DAE alone the effect is removed by hand
        daeSpecialDurations: ["isCheck", "isSkill"],
        options: { transfer: false, durationSeconds: 60, description: `${description} Remove this effect after that check.` },
        changes: [helper.unsignedAddChange("1d4", 20, "system.rolls.ability.check.bonus")],
      },
    ];
  }

}
