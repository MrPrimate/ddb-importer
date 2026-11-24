import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A failed save leaves the creature Charmed with a Speed of 0. Its Blinded and Deafened conditions
 * apply to everyone but the caster and the other targets, which a status cannot express, so they
 * stay in the effect's description, as does the repeated save at the end of each of its turns.
 */
export default class LeomundsLamentableBelaborment extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Save",
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Lamentable Belaborment",
        activityMatch: "Save",
        statuses: ["Charmed"],
        options: {
          durationSeconds: 60,
          description: "Charmed and Speed 0; spends its turn arguing the statement. Blinded and Deafened with respect to everyone except the caster and other targets. Repeat the Intelligence save at the end of each turn, ending the effect on a success.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("0", 90, "system.attributes.movement.multiplier"),
        ],
      },
    ];
  }

}
