import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, selfRange } from "../data/ActivityShapes";

/**
 * Storm Seer Lamp (The Griffon's Saddlebag: Book Two): a bonus action touching the crystal makes it
 * glow, bright light in a 5- to 20-foot radius and dim light as far again (Glow, a light effect at the
 * full 20 feet to adjust); another bonus action changes the radius or puts it out. After 8 hours of
 * glowing in total it can't glow again until dusk (one use a dusk lasting 8 hours, the total by hand).
 * Its light turns cold gray up to 3 hours before a storm reaches within a mile.
 */
export default class StormSeerLamp extends DDBEnricherData {

  static GLOW = "Glow";

  override get activity(): IDDBActivityData {
    return {
      name: StormSeerLamp.GLOW,
      activationType: "bonus",
      activationCondition: "Touch the crystal: choose a radius of 5 to 20 feet. A bonus action touching it again changes the radius or puts the light out. The lamp glows for 8 hours in total before dusk",
      targetType: "self",
      noTemplate: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "dusk", type: "recoverAll" }] },
        range: selfRange(),
        duration: activityDuration({ units: "hour", value: "8" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Storm Seer Lamp: Glow",
      activityMatch: StormSeerLamp.GLOW,
      tokenChanges: [
        helper.upgradeChange(20, 20, "token.light.bright"),
        helper.upgradeChange(40, 20, "token.light.dim"),
      ],
      options: {
        transfer: false,
        durationSeconds: 28800,
        description: "Bright light in a radius of 5 to 20 feet and dim light for as far again: set at 20 feet, lower it for a smaller radius.",
      },
    }];
  }

}
