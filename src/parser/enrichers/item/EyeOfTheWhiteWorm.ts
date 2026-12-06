import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemFeature, itemProperty, removeItemCasts, setItemCastDetails, setItemCastUses } from "./_ItemActivities";

/**
 * Eye of the White Worm (The Crooked Moon Part One), a relic: a Spellcasting Focus whose spell
 * attack and save DC bonus DDB's records carry.
 *
 * - Thought Scour (all): DDB's Detect Thoughts cast at DC 16 + the bonus, once per dusk, and 3d8
 *   Psychic to an unwilling creature whose mind you probe deeper.
 * - Mnemonic Siphon and Violation of the Real (Very Rare+): Modify Memory at the same DC once per
 *   dusk; 1d10 Psychic on a damaging Conjuration spell or its creature, once a turn.
 * - Enduring Violation (Legendary): a Conjuration spell of an hour or more lasts 24 hours without
 *   Concentration, once per dusk.
 */
export default class EyeOfTheWhiteWorm extends CrookedMoonRelic {

  get relicKey(): string {
    return "ddbEyeOfTheWhiteWorm";
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [
      itemProperty("Thought Scour: Probe Deeper", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, types: ["psychic"] })],
        condition: "You probe deeper into a creature's mind with Detect Thoughts cast from the eye; a willing target takes none",
        range: { value: null, units: "spec", special: "The creature whose mind you probe" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
      }),
    ];
    if (this.veryRare) {
      activities.push(itemProperty("Violation of the Real", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["psychic"] })],
        condition: "The first time in a turn a Conjuration spell you cast with a spell slot, or a creature it summons, deals damage: one target",
        range: { value: null, units: "spec", special: "One target the spell or creature damages" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
      }));
    }
    if (this.legendary) {
      activities.push(itemFeature("Enduring Violation", {
        condition: "When you cast a Conjuration spell with a duration of 1 hour or more: it lasts 24 hours and no longer requires Concentration",
        period: "dusk",
      }));
    }
    return activities;
  }

  override get override(): IDDBOverrideData {
    return { ...this.rootOverride, retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    // the root carries every rarity's casts but builds at Rare
    if (this.isRoot) removeItemCasts(this.data, ["Modify Memory"]);
    setItemCastUses(this.data, { limited: ["Detect Thoughts", "Modify Memory"], period: "dusk" });
    setItemCastDetails(this.data, {
      "Detect Thoughts": { dc: this.dc },
      "Modify Memory": { dc: this.dc },
    });
    // DDB's parse reads Enduring Violation's "no longer requires Concentration" as true of the
    // eye's own casts; it is true only of the Conjuration spells that property extends
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.type !== "cast") continue;
      const properties = foundry.utils.getProperty(activity, "spell.properties") as string[] | undefined;
      if (properties?.includes("concentration")) {
        foundry.utils.setProperty(activity, "spell.properties", properties.filter((property) => property !== "concentration"));
      }
    }
  }

}
