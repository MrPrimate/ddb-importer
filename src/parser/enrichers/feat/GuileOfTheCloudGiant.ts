import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Bigby Presents: Glory of the Giants Guile of the Cloud Giant. Cloudy Escape is DDB's reaction,
 * routed here by name: you gain resistance to the hitting attack's damage and teleport up to 30
 * feet. The resistance covers every type, since the attack's type is not known, and lasts for
 * "that attack's damage": DAE's `isDamaged` ends it at the next damage taken, which only midi-qol
 * implements, so without midi it lasts to the end of the current turn (as Gift of the Chromatic
 * Dragon's Reactive Resistance). The effect is built on DDB's action, which merges into the feat
 * with its own activity's effect links.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class GuileOfTheCloudGiant extends Generic {

  static CLOUDY_ESCAPE = "Guile of the Cloud Giant: Cloudy Escape";

  get isEscape(): boolean {
    return this.name === GuileOfTheCloudGiant.CLOUDY_ESCAPE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isEscape) return null;
    return {
      name: GuileOfTheCloudGiant.CLOUDY_ESCAPE,
      activationType: "reaction",
      activationCondition: "A creature you can see hits you with an attack roll; then teleport up to 30 feet to a space you can see",
      targetType: "self",
      data: {
        range: rangePatch({ units: "ft", value: "30" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isEscape) return [];
    return [
      {
        name: "Cloudy Escape: Resistance",
        activityMatch: GuileOfTheCloudGiant.CLOUDY_ESCAPE,
        options: {
          expiry: "turnEnd",
          description: "Resistance to the triggering attack's damage.",
        },
        daeSpecialDurations: ["isDamaged"],
        changes: [
          DDBEnricherData.ChangeHelper.damageResistanceChange("ALL"),
        ],
      },
    ];
  }

}
