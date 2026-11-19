import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Northlands Frost Eyed. With AC5e, Bright Eyed gives Perception Advantage in Bright Light and
 * removes Disadvantage in Dim Light, read from the roller's token light level; Ice Tracker's
 * Survival Advantage in snow or ice is an opt-in. Survival proficiency comes from DDB; ignoring
 * snowy terrain is description.
 */
export default class FrostEyed extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Frost Eyed",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("skill.prc && rollingActor.lightLevel.bright", 20, "flags.automated-conditions-5e.skill.advantage"),
          DDBEnricherData.ChangeHelper.ac5eChange("skill.prc && rollingActor.lightLevel.dim", 20, "flags.automated-conditions-5e.skill.noDisadvantage"),
          DDBEnricherData.ChangeHelper.ac5eChange("optin; name=Ice Tracker; description=In snow or ice; skill.sur", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on Wisdom (Perception) checks in Bright Light and no Disadvantage on them in Dim Light; Advantage on Survival checks in snow or ice.",
        },
      },
    ];
  }

}
