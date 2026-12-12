import DDBEnricherData from "../../data/DDBEnricherData";
import Maneuver from "./Maneuver";


export default class ManeuverQuickToss extends Maneuver {
  override get type(): IDDBActivityType {
    return this.useMidiAutomations
      ? DDBEnricherData.ACTIVITY_TYPES.UTILITY
      : DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        midiOnly: true,
        daeSpecialDurations: ["1Attack"],
        options: { durationSeconds: 6, expiry: "turnStart" },
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange(this.diceString, 20, "system.rolls.damage.mwak.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange(this.diceString, 20, "system.rolls.damage.rwak.bonus"),
        ],
      },
    ];
  }

}
