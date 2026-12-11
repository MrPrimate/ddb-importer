import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, instantDuration, selfRange, targetPatch } from "../data/ActivityShapes";

/**
 * Mythallar Cloak (Netheril's Fall): 10 charges, 1d10 back at dawn (DDB's). A Bonus Action and a
 * charge activate it for 1 minute (ended early by hand): a Fly Speed of 30 feet and hover, and once
 * on each of your turns a hit can deal an extra 1d4 Radiant. The parse made the activation the
 * radiant damage and gave the flight as an always-on transfer effect; the flight is applied by the
 * activation instead, and the radiant damage is its own once-per-turn roll spending nothing.
 */
export default class MythallarCloak extends DDBEnricherData {

  static ACTIVATE = "Activate the Cloak";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: MythallarCloak.ACTIVATE,
      activationType: "bonus",
      targetSelf: true,
      noTemplate: true,
      data: {
        range: selfRange(),
        duration: activityDuration({ units: "minute", value: "1", special: "Or until you end it early (no action required)" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Radiant Strike", type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateDamage: true,
          generateTarget: true,
          activationOverride: { type: "special", value: null, condition: "Once on each of your turns while the cloak is active, when you hit a creature with an attack roll and deal damage" },
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["radiant"] })],
          targetOverride: targetPatch({ type: "creature", count: "1", override: true }),
        },
        overrides: {
          noConsumeTargets: true,
          noTemplate: true,
          data: {
            duration: instantDuration(),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Mythallar Cloak: Active",
        activityMatch: MythallarCloak.ACTIVATE,
        options: { transfer: false, durationSeconds: 60, description: "A Fly Speed of 30 feet and you can hover; once on each of your turns a hit deals an extra 1d4 Radiant damage. If you are aloft when it ends, you fall." },
        changes: [
          helper.upgradeChange("30", 20, "system.attributes.movement.speeds.fly"),
          helper.overrideChange("true", 20, "system.attributes.movement.hover"),
        ],
      },
    ];
  }

}
