import Maneuver from "./Maneuver";
import { activityActivation, activitySave } from "../../data/ActivityShapes";

export default class ManeuverMenacingAttack extends Maneuver {
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Save vs Frightened",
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
              onSave: "full",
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
        name: "Menaced",
        statuses: ["Frightened"],
        activityMatch: "Save vs Frightened",
        options: { expiry: "sourceEnd" },
      },
    ];
  }

  override get ignoredConsumptionActivities(): string[] {
    return ["Save vs Frightened"];
  }

}
