import Maneuver from "./Maneuver";
import { activityActivation, activitySave } from "../../data/ActivityShapes";

export default class ManeuverPushingAttack extends Maneuver {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Save vs Pushed",
          type: Maneuver.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateTarget: true,
          generateRange: true,
          generateConsumption: false,
          generateActivation: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
          }),
        },
        overrides: {
          data: {
            damage: {
              onSave: "none",
            },
            save: activitySave({
              ability: ["str"],
              dc: "8 + @prof + max(@abilities.dex.mod, @abilities.str.mod)",
            }),
          },
        },
      },
    ];
  }

  override get ignoredConsumptionActivities(): string[] {
    return ["Save vs Pushed"];
  }

}
