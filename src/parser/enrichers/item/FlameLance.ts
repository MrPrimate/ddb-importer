import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Flame Lance (Dungeons of Drakkenheim): a +1 lance (DDB's) with a 5-charge tank (DDB's) that
 * refills only when, once per day, a vial of alchemist's fire is poured in. An action and 1 or more
 * charges cast burning hands (save DC 15), 1st level for 1 charge and a level higher per extra
 * charge, as consumption scaling (DDB's item spell or the one read from the description).
 */
export default class FlameLance extends DDBEnricherData {

  static SPELL = "Burning Hands";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Refill the Tank", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "action",
        activationCondition: "Pour a vial of alchemist's fire into the tank",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "-@item.uses.spent",
        addActivityConsume: true,
        data: {
          uses: limitedUses({ max: "1", period: "day" }),
        },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.type !== "cast" || !(activity.name ?? "").startsWith(FlameLance.SPELL)) continue;
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "itemUses", target: "", value: "1", scaling: { mode: "amount", formula: "" } },
      ]);
      foundry.utils.setProperty(activity, "consumption.scaling", { allowed: true, max: "@item.uses.value" });
      // a cast can carry a per-spell use of its own; the charges are the only cost
      activity.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(activity, "spell.challenge", { save: "15", attack: null, override: true });
    }
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "5"), retainActivityUseSpent: true };
  }
}
