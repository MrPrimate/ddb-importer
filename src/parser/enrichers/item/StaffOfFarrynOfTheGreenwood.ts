import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemFeature, itemHeal, itemProperty, removeItemCasts, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { activityTemplate, feetRange, instantDuration, limitedUses, specialRange } from "../data/ActivityShapes";

/**
 * Staff of Farryn of the Greenwood (The Crooked Moon Part One), a relic quarterstaff: a Spellcasting
 * Focus whose spell attack and save DC bonus DDB's records carry. Living Ward's Necrotic Resistance
 * is on DDB's Rare record only, so the other records take it here.
 *
 * - Servant of the Cycle (all): DDB's Cure Wounds cast at level 3, three times a dusk, then 1d10
 *   Necrotic on your next hit before the end of your next turn.
 * - Cycle's Balance and Sacrifice of Flesh (Very Rare+): DDB's Revivify cast once per dusk, then
 *   4d10 Necrotic to the next creature that fails a save against your spell within the hour and
 *   creatures of your choice within 20 feet of it; the second is described.
 * - Death Blossom (Legendary): a Reaction when a creature dies within 60 feet, 4d8 healing and 2d8
 *   Temporary Hit Points to creatures of your choice within 30 feet of it, once per dusk.
 */
export default class StaffOfFarrynOfTheGreenwood extends CrookedMoonRelic {

  static BLOSSOM = "Death Blossom";

  get relicKey(): string {
    return "ddbStaffOfFarrynOfTheGreenwood";
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return { noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    const activities: IDDBAdditionalActivity[] = [
      itemProperty("Servant of the Cycle", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["necrotic"] })],
        condition: "The next time you hit with an attack before the end of your next turn, after casting Cure Wounds from the staff",
        range: specialRange("The creature hit"),
        noeffect: true,
        data: instant,
      }),
    ];
    if (this.veryRare) {
      activities.push(
        itemProperty("Cycle's Balance", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
          damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, types: ["necrotic"] })],
          condition: "Within 1 hour of casting Revivify from the staff, the next time a creature fails a saving throw against a spell you cast: it and creatures of your choice within 20 feet of it",
          template: activityTemplate({ type: "radius", size: "20" }),
          range: specialRange("Centred on the creature that failed"),
          noeffect: true,
          data: instant,
        }),
        itemFeature("Sacrifice of Flesh", {
          condition: "A spell you cast restores Hit Points: take Necrotic damage up to twice its level (it can't be reduced or prevented), and the target regains three times that much more",
        }),
      );
    }
    if (this.legendary) {
      activities.push(
        itemHeal(StaffOfFarrynOfTheGreenwood.BLOSSOM, DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, types: ["healing"] }), {
          activationType: "reaction",
          condition: "A creature you can see within 60 feet of you dies: creatures of your choice within 30 feet of it",
          template: activityTemplate({ type: "radius", size: "30" }),
          range: feetRange("60"),
          uses: limitedUses({ max: "1", period: "dusk" }),
          data: instant,
        }),
        itemHeal(`${StaffOfFarrynOfTheGreenwood.BLOSSOM}: Temporary Hit Points`, DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["temphp"] }), {
          condition: "The creatures Death Blossom heals also gain these",
          template: activityTemplate({ type: "radius", size: "30" }),
          range: feetRange("60"),
          data: instant,
        }),
      );
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    // DDB's Rare record already grants the Resistance
    if (this.bonus === 1 && !this.isRoot) return [];
    return [
      {
        name: "Living Ward",
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Resistance to Necrotic damage while you hold the staff.",
        },
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("necrotic")],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { ...this.rootOverride, retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    // the root carries every rarity's casts but builds at Rare
    if (this.isRoot) removeItemCasts(this.data, ["Revivify"]);
    setItemCastUses(this.data, { limited: ["Cure Wounds"], period: "dusk", max: "3" });
    setItemCastUses(this.data, { limited: ["Revivify"], period: "dusk" });
    setItemCastDetails(this.data, { "Cure Wounds": { level: 3 } });
  }

}
