import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { renameRestrictedAttacks } from "./_RestrictedAttacks";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Starmetal Shard Spear (The Griffon's Saddlebag: Book Two), a +1 spear (DDB's) that flies back to
 * your hand after a ranged attack. A hit with its head can leave one of its 3 shards in the target; a
 * bonus action and the command word call every embedded shard back, 1d6 slashing for each as it
 * leaves (Recall Shards, scaled to the shards in the target, in place of DDB's restricted attack). All
 * 3 in one creature also halve its speed until the end of your next turn (Recall Shards: All 3, its own
 * activity so the slowing effect is only offered then).
 * A shard more than 120 feet from the spear returns harmlessly.
 */
export default class StarmetalShardSpear extends DDBEnricherData {

  static RECALL = "Recall Shards";

  static ALL = "Recall Shards: All 3";

  static RECALL_DATA = {
    duration: instantDuration(),
    damage: { critical: { allow: false } },
  } as Partial<I5eActivity>;

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(StarmetalShardSpear.RECALL, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "(@scaling)d6", types: ["slashing"] })],
        activationType: "bonus",
        condition: "Speak the command word: the embedded shards fly back to the spear. Scale this to the shards in the creature (use Recall Shards: All 3 when all 3 are in one creature)",
        range: { value: "120", units: "ft" },
        noeffect: true,
        data: StarmetalShardSpear.RECALL_DATA,
      }),
      itemProperty(StarmetalShardSpear.ALL, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["slashing"] })],
        activationType: "bonus",
        condition: "Speak the command word with all 3 shards embedded in the same creature: they fly back to the spear, and its speed is halved until the end of your next turn",
        range: { value: "120", units: "ft" },
        data: StarmetalShardSpear.RECALL_DATA,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Starmetal Shards: Slowed",
      activityMatch: StarmetalShardSpear.ALL,
      changes: [DDBEnricherData.ChangeHelper.multiplyChange("0.5", 30, "system.attributes.movement.multiplier")],
      options: {
        transfer: false,
        durationSeconds: 6,
        expiry: "sourceEnd",
        description: "All 3 shards were embedded in you when they were recalled: your speed is halved until the end of the spear wielder's next turn.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        renameRestrictedAttacks(enricher.data, () => null);
      },
    };
  }

  override async cleanup(): Promise<void> {
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.name !== StarmetalShardSpear.RECALL) continue;
      // one to three shards: dnd5e's scaling counts from 1, so @scaling is the shards chosen
      foundry.utils.setProperty(activity, "consumption.scaling", { allowed: true, max: "3" });
    }
  }

}
