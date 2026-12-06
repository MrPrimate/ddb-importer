import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Barghest Collar (Frontiers of Eberron: Quickstone): as a Bonus Action you take a goblin form, your
 * size Small and without your Quadruped and Bite traits, for up to 4 hours in all (spent in periods
 * of at least 1 minute; 2 hours come back for every 12 hours unused, tracked by hand). The form's
 * size is an override effect on the transform.
 */
export default class BarghestCollar extends DDBEnricherData {

  static FORM = "Goblin Form";

  override get activity(): IDDBActivityData {
    return {
      name: BarghestCollar.FORM,
      activationCondition: "Bark the command word. Up to 4 hours in all, in periods of at least 1 minute; regains 2 hours for every 12 hours unused",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: BarghestCollar.FORM,
      activityMatch: BarghestCollar.FORM,
      options: {
        transfer: false,
        durationSeconds: 14400,
        description: "A goblin form with your choice of physical characteristics. Your size is Small and you lose your Quadruped and Bite traits; your other statistics don't change.",
      },
      changes: [DDBEnricherData.ChangeHelper.overrideChange("sm", 30, "system.traits.size")],
    }];
  }

}
