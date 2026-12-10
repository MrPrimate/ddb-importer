import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Iron Mind (Obojima: Tales from the Tall Grass): for 1 hour, Advantage on saving throws against
 * being charmed and Resistance to Psychic damage. DDB's effect had the Resistance only. With AC5e
 * the Advantage is automatic on a save against a charm, and an opt-in on a save to end one; without
 * AC5e the effect describes it.
 */
export default class IronMind extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Iron Mind";
    return [
      {
        name,
        changes: [helper.damageResistanceChange("psychic")],
        ac5eChanges: [
          helper.ac5eChange("riderStatuses.charmed", 20, "flags.automated-conditions-5e.save.advantage"),
          helper.ac5eChange(
            `optin; name=${name}; description=A saving throw to end the Charmed condition; rollingActor.statuses.charmed && !riderStatuses.charmed`,
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Resistance to Psychic damage, and Advantage on saving throws against being charmed.",
        },
      },
    ];
  }

}
