import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemFeature, itemProperty, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Scythe of the Harvest Terror (The Crooked Moon Part One), a relic halberd whose +1 to +3 is DDB's
 * magic bonus.
 *
 * - Feed on Fear (all): once a turn, 1d10 Psychic (2d10 Legendary) on hitting a Frightened creature.
 * - Sweep of Dread (all): DDB's Fear cast at DC 16 + the bonus without Concentration, once per dusk.
 * - Harvest of the Hidden Word and Seed of Terror (Very Rare+): Bonus Action Charisma and Wisdom
 *   saves at the same DC, a secret learned or Frightened until the end of your next turn.
 * - Lurking Terror (Legendary): a Reaction teleport of up to 60 feet.
 */
export default class ScytheOfTheHarvestTerror extends CrookedMoonRelic {

  static SEED = "Seed of Terror";

  get relicKey(): string {
    return "ddbScytheOfTheHarvestTerror";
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
      itemProperty("Feed on Fear", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: this.legendary ? 2 : 1, denomination: 10, types: ["psychic"] })],
        condition: "Once during your turn, when you hit a Frightened creature with the scythe",
        range: { value: null, units: "spec", special: "The creature hit" },
        noeffect: true,
        data: instant,
      }),
    ];
    if (this.veryRare) {
      activities.push(
        itemProperty("Harvest of the Hidden Word", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
          activationType: "bonus",
          save: { ability: ["cha"], formula: `${this.dc}` },
          condition: "A Frightened creature you can see: on a failure you learn one fact it deliberately keeps secret, and it is immune to this for 24 hours",
          range: { value: null, units: "spec", special: "A Frightened creature you can see" },
          noeffect: true,
          data: instant,
        }),
        itemProperty(ScytheOfTheHarvestTerror.SEED, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
          activationType: "bonus",
          save: { ability: ["wis"], formula: `${this.dc}` },
          condition: "Immediately after you hit a creature with the scythe: one creature within 30 feet of it",
          range: { value: null, units: "spec", special: "Within 30 feet of the creature hit" },
          data: instant,
        }),
      );
    }
    if (this.legendary) {
      activities.push(itemFeature("Lurking Terror", {
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activationType: "reaction",
        condition: "A Frightened creature you can see ends its turn within 60 feet of you: teleport up to 60 feet to an unoccupied space it can see",
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.veryRare) return [];
    return [
      {
        name: ScytheOfTheHarvestTerror.SEED,
        activityMatch: ScytheOfTheHarvestTerror.SEED,
        statuses: ["Frightened"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "sourceEnd",
          description: "Frightened until the end of the scythe wielder's next turn.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { ...this.rootOverride, retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: ["Fear"], period: "dusk" });
    setItemCastDetails(this.data, { Fear: { dc: this.dc, ignoreProperties: ["concentration"] } });
  }

}
