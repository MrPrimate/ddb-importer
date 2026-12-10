import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCast, itemUses, shippedItemSpellNames } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Failed Experiment Wand (Acquisitions Incorporated): 2 charges a day (back at dawn here; DDB's
 * parse has no recovery). An action and 1 or more charges cast a green-flamed fireball or a blue
 * lightning bolt at random (save DC 15), 3rd level for 1 charge and a level higher per extra
 * charge, as the Wand of Fireballs casts scale. Which Spell rolls the d2 that picks the cast, and
 * spending the last charge calls for a d20 (on a 1 the wand crumbles to ash).
 */
export default class FailedExperimentWand extends DDBEnricherData {

  static SPELLS = ["Fireball", "Lightning Bolt"];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemActivity("Which Spell", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "Before each use: 1, fireball; 2, lightning bolt",
        data: { roll: activityRoll({ formula: "1d2", name: "Random Spell" }) },
      }),
      ...FailedExperimentWand.SPELLS
        .filter((spell) => !shipped.includes(spell))
        .map((spell) => itemCast(spell, { charges: 1, dc: 15 })),
      lastChargeCheck(),
    ];
  }

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.type !== "cast" || !FailedExperimentWand.SPELLS.some((spell) => (activity.name ?? "").startsWith(spell))) continue;
      // a shipped cast can carry a per-spell use of its own; the charges are the only cost
      activity.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "itemUses", target: "", value: "1", scaling: { mode: "amount", formula: "" } },
      ]);
      foundry.utils.setProperty(activity, "consumption.scaling", { allowed: true, max: "@item.uses.value" });
      foundry.utils.setProperty(activity, "spell.challenge", { save: "15", attack: null, override: true });
    }
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "2", [{ period: "dawn", type: "recoverAll" }]);
  }

}
