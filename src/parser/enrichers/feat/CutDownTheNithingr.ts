import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Cut Down the Nithingr: Coward's Bane is +2 damage against a Frightened target with AC5e. Frightful Visage is description. */
export default class CutDownTheNithingr extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Coward's Bane",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("bonus=2; opponentActor.statuses.frightened", 20, "flags.automated-conditions-5e.damage.bonus"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "+2 to damage rolls against creatures with the Frightened condition.",
        },
      },
    ];
  }

}
