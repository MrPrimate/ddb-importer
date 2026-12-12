import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Devil's Ink: a failed Dexterity save marks the target with a fiendish tattoo for 24 hours. Devils'
 * Advantage on attacks against it and its Disadvantage on saves against devils are by hand, as
 * neither module can tell a devil from another fiend; the effect is the marker.
 */
export default class DevilsInk extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fiendish Tattoo",
        activityTypesMatch: ["save"],
        options: {
          durationSeconds: 86400,
          description: "Devils have Advantage on attack rolls against this creature, and it has Disadvantage on saving throws against the spells and abilities of devils.",
        },
      },
    ];
  }

}
