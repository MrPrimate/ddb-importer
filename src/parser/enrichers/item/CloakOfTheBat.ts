import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, rangePatch, specialActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Cloak of the Bat: Advantage on Stealth while worn, and a Fly Speed of 40 feet only while you grip
 * its edges in Dim Light or Darkness. DDB's modifiers give the fly speed permanently; it moves to a
 * "Grip Edges" activity applying "Fly Speed" to you (the official 2024 item's activity shape; its
 * effect only marks Flying, ours also sets the speed), and the item's own effect keeps only the
 * Stealth Advantage. Polymorph into a bat stays DDB's item cast, set to the wearer as an action in Dim
 * Light or Darkness.
 */
export default class CloakOfTheBat extends DDBEnricherData {

  static GRIP = "Grip Edges";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: CloakOfTheBat.GRIP, type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateDuration: true,
          generateConsumption: false,
          activationOverride: specialActivation("In an area of Dim Light or Darkness"),
          targetOverride: targetPatch({ type: "self", count: "", choice: false, template: templatePatch({ type: "" }) }),
          rangeOverride: rangePatch({ units: "self" }),
          durationOverride: durationPatch({ units: "spec", special: "While you grip the edges in Dim Light or Darkness" }),
        },
        overrides: {
          noConsumeTargets: true,
          noTemplate: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fly Speed",
        activityMatch: CloakOfTheBat.GRIP,
        statuses: ["Flying"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "A Fly Speed of 40 feet while you grip the cloak's edges in Dim Light or Darkness; it ends if you let go or leave the dim light or darkness.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("40", 20, "system.attributes.movement.speeds.fly"),
        ],
      },
    ];
  }

  // DDB's Polymorph cast is on the wearer, in dim light or darkness, as the official 2024 item's
  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.type !== "cast" || !(activity.name ?? "").startsWith("Polymorph")) continue;
      activity.activation = { type: "action", value: 1, condition: "In an area of Dim Light or Darkness", override: true } as I5eActivity["activation"];
      activity.target = {
        override: true,
        template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        affects: { count: "", type: "self", choice: false, special: "" },
        prompt: false,
      } as I5eActivity["target"];
    }
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        // the fly speed is the Grip Edges effect's, not the worn cloak's
        for (const effect of enricher.data.effects ?? []) {
          if (!effect.transfer || !effect.system?.changes) continue;
          effect.system.changes = effect.system.changes.filter((change: IActiveEffectChangeData) =>
            change.key !== "system.attributes.movement.speeds.fly");
        }
      },
    };
  }

}
