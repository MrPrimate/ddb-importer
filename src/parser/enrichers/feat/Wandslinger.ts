import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Frontiers of Eberron Fighting Style feat. DDB's modifier gives Arcane Aim's +1 to spell attacks.
 * dnd5e's spell save DC bonus cannot be scoped to cantrips, so Mystic Force's +1 is AC5e's DC
 * modifier, applied when a cantrip's save activity is used.
 */
export default class Wandslinger extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mystic Force",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=1; isCantrip",
            20,
            "flags.automated-conditions-5e.save.modifyDC",
          ),
        ],
      },
    ];
  }

}
