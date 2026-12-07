import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Devil's Detail Eyepatch (The Griffon's Saddlebag: Book One): you see through the patch as a working
 * eye (by hand). Once per dawn (DDB's use), a bonus action and command word give Darkvision 60 feet,
 * or 60 more feet, for 1 hour, seeing through magical darkness as nonmagical (Devil's Sight, in place
 * of DDB's always-on Darkvision).
 */
export default class DevilsDetailEyepatch extends DDBEnricherData {

  static SIGHT = "Devil's Sight";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: DevilsDetailEyepatch.SIGHT,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Devil's Detail Eyepatch: Devil's Sight",
      activityMatch: DevilsDetailEyepatch.SIGHT,
      changes: [DDBEnricherData.ChangeHelper.addChange("60", 20, "system.attributes.senses.ranges.darkvision")],
      options: {
        transfer: false,
        durationSeconds: 3600,
        description: "Darkvision with a range of 60 feet, or 60 feet more if you already have it. You can see through magical Darkness as if it were nonmagical Darkness.",
      },
    }];
  }

}
