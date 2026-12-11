import Maneuver from "./Maneuver";
import { activityActivation, activitySave } from "../../data/ActivityShapes";

export default class ManeuverGoadingAttack extends Maneuver {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Save vs Goading",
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
              ability: ["wis"],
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
        name: "Goaded",
        activityMatch: "Save vs Goading",
        options: { expiry: "sourceEnd" },
      },
    ];
  }

  override get ignoredConsumptionActivities(): string[] {
    return ["Save vs Goading"];
  }

}
