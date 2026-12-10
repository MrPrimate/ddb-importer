import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Iridescent Armor (Grim Hollow Campaign Guide): +1 to Armor Class (DDB's). Once per dawn a Magic
 * action turns the cape into dragonfly wings for a Fly speed of 30 feet for 1 hour, or 60 feet for 2
 * hours with at least Stage 1 of the Fey Transformation: two applied effects to pick from, in place
 * of DDB's permanent Fly speed.
 */
export default class IridescentArmor extends DDBEnricherData {

  static WINGS = "Dragonfly Wings";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: IridescentArmor.WINGS,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: { duration: activityDuration({ units: "hour", value: "1", special: "2 hours with Stage 1 of the Fey Transformation" }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: IridescentArmor.WINGS,
        activityMatch: IridescentArmor.WINGS,
        changes: [helper.upgradeChange("30", 20, "system.attributes.movement.speeds.fly")],
        options: { transfer: false, durationSeconds: 3600, description: "You have a Fly speed of 30 feet." },
      },
      {
        name: `${IridescentArmor.WINGS} (Fey Transformation)`,
        activityMatch: IridescentArmor.WINGS,
        changes: [helper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly")],
        options: { transfer: false, durationSeconds: 7200, description: "Stage 1 of the Fey Transformation or higher: you have a Fly speed of 60 feet." },
      },
    ];
  }

}
