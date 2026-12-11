import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Amulet of the Spirit Naga (The Griffon's Saddlebag: Book Two): immunity to poison damage and the
 * Poisoned condition (DDB's modifiers). Dying while wearing it returns you to life once with half
 * your hit points: a utility on a use of its own that never recovers, as the amulet then loses the
 * property. The parsed effect listed the Poisoned immunity twice.
 */
export default class AmuletOfTheSpiritNaga extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const revive = itemFeature("Return to Life", {
      condition: "When you die while wearing the amulet (not of old age): return to life with half your hit points, restoring missing body parts and curing poisons and normal diseases. The amulet then loses this property",
      roll: activityRoll({ formula: "floor(@attributes.hp.max / 2)", name: "Hit Points Restored" }),
    });
    foundry.utils.setProperty(revive, "overrides.addActivityConsume", true);
    foundry.utils.setProperty(revive, "overrides.noConsumeTargets", false);
    foundry.utils.setProperty(revive, "overrides.data.uses", { spent: 0, max: "1", recovery: [] });
    return [revive];
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      func: ({ enricher }) => {
        // DDB grants the Poisoned immunity twice; keep one
        for (const effect of (enricher.data.effects ?? []) as I5eEffectData[]) {
          const changes = foundry.utils.getProperty(effect, "system.changes") as IActiveEffectChangeData[] | undefined;
          if (!changes) continue;
          const seen = new Set<string>();
          foundry.utils.setProperty(effect, "system.changes", changes.filter((change) => {
            const key = `${change.key}|${change.value}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          }));
        }
      },
    };
  }

}
