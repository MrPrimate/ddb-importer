import Maneuver from "./Maneuver";
import { activityActivation, activitySave } from "../../data/ActivityShapes";

export default class ManeuverTripAttack extends Maneuver {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Save vs Trip",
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

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Tripped",
        activityMatch: "Save vs Trip",
        statuses: ["Prone"],
      },
    ];
  }

  override get ignoredConsumptionActivities(): string[] {
    return ["Save vs Trip"];
  }

}
