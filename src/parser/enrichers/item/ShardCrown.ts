import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCastSpellName, itemFeature, itemUses, removeItemCasts, removeItemSpellListEntries, setItemCastDetails } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";
import { activityDuration, activitySave, attackPatch, bonusActivation, damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Shard Crown (Heliana's Guide to Monster Hunting: Part 1): 5, 8 or 12 charges (1d4 + 1, 1d4 + 4 or
 * 1d8 + 4 at dawn). Magnetobolt at will (+7, +8 or +9, or your spell attack modifier if higher), and
 * in extreme cold levitate (and fly from Very Rare) on yourself at will: DDB's casts, the cantrip no
 * longer spending a charge and the Rare crown without fly. Bloodbend spends a charge (DC 15, 16 or 17
 * Wisdom save, a one-word command); Very Rare adds Magnetovision and Legendary Crown of Shards (+9,
 * 90 feet, 4d6 piercing, ignoring half and three-quarters cover). Ferrous critical hits against you
 * becoming normal hits is by hand. DDB's unsuffixed record reads as Rare.
 */
export default class ShardCrown extends DDBEnricherData {

  get recordName(): string {
    return this.ddbName;
  }

  tier<T>(values: { rare: T; "very rare": T; legendary: T }): T {
    return rarityValue(this.recordName, values);
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Bloodbend",
      activationType: "action",
      activationCondition: "Gesture at a creature with blood and speak a one-word command (Throw, Sit or Attack): on a failure it uses its reaction to obey, or the next time it regains its reaction",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        save: activitySave({ ability: ["wis"], dc: this.tier({ rare: "15", "very rare": "16", legendary: "17" }) }),
        // the parser reads the Legendary crown's shard damage into the save
        damage: damagePatch({ onSave: "none", parts: [] }),
        range: feetRange("30"),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const result: IDDBAdditionalActivity[] = [];
    if (rarityAtLeast(this.recordName, "very rare", "rare")) {
      result.push(itemFeature("Magnetovision", {
        activationType: "bonus",
        condition: "You sense the location of all ferrous metal within 60 feet of you; a thin sheet of lead blocks it",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "10" }),
      }));
    }
    if (rarityAtLeast(this.recordName, "legendary", "rare")) {
      result.push(itemActivity("Crown of Shards", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        flatAttack: "9",
        addItemConsume: true,
        itemConsumeValue: "1",
        noConsumeTargets: false,
        requireMagic: true,
        data: {
          attack: attackPatch({ ability: "none", type: "ranged", classification: "spell" }),
          range: feetRange("90"),
          duration: instantDuration(),
          damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["piercing"] })] }),
        } as Partial<I5eActivity>,
      }, {
        activationOverride: bonusActivation("A shard that bends around corners and ignores half and three-quarters cover"),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: templatePatch(),
          override: true,
        }),
      }));
    }
    return result;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, this.tier({ rare: "5", "very rare": "8", legendary: "12" }), [{
      period: "dawn",
      type: "formula",
      formula: this.tier({ rare: "1d4 + 1", "very rare": "1d4 + 4", legendary: "1d8 + 4" }),
    }]);
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    if (!rarityAtLeast(this.recordName, "very rare", "rare")) {
      removeItemCasts(data, ["Fly"]);
      removeItemSpellListEntries(this, ["Fly"]);
    }
    const cold = { type: "action" as TActivationCost, value: 1, condition: "In extreme cold, on yourself only" };
    setItemCastDetails(data, { "Levitate": { activation: cold }, "Fly": { activation: cold } });
    const attack = this.tier({ rare: "7", "very rare": "8", legendary: "9" });
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type !== "cast") continue;
      // all three are at will: the cantrip always, levitate and fly in extreme cold on yourself
      foundry.utils.setProperty(activity, "consumption.targets", []);
      if (itemCastSpellName(activity) === "Magnetobolt") {
        foundry.utils.setProperty(activity, "spell.challenge", { attack, save: null, override: true });
      }
    }
  }

}
