import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Exploring Eberron Juggernaut Plating. Adamantine Body turns any Critical Hit against you into a
 * normal hit, which only midi-qol and AC5e can do (DDB sends no critical-hit immunity modifier).
 * Protecting donned armor from effects is description only.
 */
export default class JuggernautPlating extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Adamantine Body",
        options: {
          transfer: true,
          description: "Any Critical Hit against you becomes a normal hit.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.noCritical.all"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.noCritical"),
        ],
      },
    ];
  }

}
