import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation } from "../data/ActivityShapes";

/**
 * Northlands Lightning Mastery, the "Thor's Fury" DDB action: after dealing Lightning damage with a
 * spell of level 1+, spend a use for one of three effects on the creature. The lingering damage is
 * half of what the spell dealt (save to negate), so it is description; the Vulnerability ends on a
 * Constitution save at the end of each of its turns, rolled by hand.
 */
export default class ThorsFury extends DDBEnricherData {

  static TRIGGER = "You deal Lightning damage to a creature with a spell of level 1 or higher";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Stunning Shock",
      activationType: "special",
      activationCondition: `${ThorsFury.TRIGGER} and it failed its save against the spell`,
      targetType: "creature",
      addItemConsume: true,
    };
  }

  static option(name: string, condition: string): IDDBAdditionalActivity {
    return {
      init: { name, type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
      build: {
        generateConsumption: true,
        generateTarget: true,
        generateActivation: true,
        activationOverride: activityActivation({ type: "special", value: 1, condition }),
      },
      overrides: { targetType: "creature", addItemConsume: true },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ThorsFury.option("Lingering Shock", `${ThorsFury.TRIGGER}: it takes half that Lightning damage again at the start of its next turn unless it saves against your spell save DC`),
      ThorsFury.option("Lightning Vulnerability", ThorsFury.TRIGGER),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Stunning Shock: Stunned",
        activityMatch: "Stunning Shock",
        statuses: ["Stunned"],
        options: { expiry: "sourceEnd", description: "Stunned until the end of the caster's next turn." },
      },
      {
        name: "Lightning Vulnerability",
        activityMatch: "Lightning Vulnerability",
        changes: [DDBEnricherData.ChangeHelper.damageVulnerabilityChange("lightning")],
        options: { durationSeconds: 60, description: "Vulnerability to Lightning damage; a Constitution save against the spell save DC at the end of each of its turns ends it." },
      },
    ];
  }

}
