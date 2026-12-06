import DDBEnricherData from "../data/DDBEnricherData";
import { srdCreatureKey } from "../../companions/types/SRDItemSummonTable";
import { itemFeature, itemUses } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";

/**
 * Felinobelix (Heliana's Guide to Monster Hunting: Part 2): 3 charges (Legendary 6), all back at
 * dawn. Reroll spends one when you roll a die (no action), for a second die of the same size, keeping
 * either; Legendary adds Reroll Another, a reaction on a die rolled by a creature you can see within 30
 * feet. A 1 on the second die summons the devil for the attuner's level, the same hostile individual
 * each time: an Imp (levels 1 to 4), Barbed Devil (5 to 8), Bone Devil (9 to 12), Ice Devil (13 to 16)
 * or Pit Fiend (17 to 20), as summon profiles by character level (the 2024 stat blocks, as DDB files
 * the book under the 2024 rules), keeping their own disposition. DDB's parse had a reaction (the Legendary text) on every
 * record. DDB's unsuffixed record reads as Rare.
 */
export default class Felinobelix extends DDBEnricherData {

  static DEVILS: [string, number, number][] = [
    ["Imp", 1, 4],
    ["Barbed Devil", 5, 8],
    ["Bone Devil", 9, 12],
    ["Ice Devil", 13, 16],
    ["Pit Fiend", 17, 20],
  ];

  get recordName(): string {
    return this.ddbParser?.originalName ?? this.name;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get summonsFunction(): ((data: ICompanionData) => Promise<ICompanionResult>) | null {
    return DDBImporter.lib.DDBSummonsInterface.getFelinobelixDevils;
  }

  override get generateSummons(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Devil Summoned",
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      activationType: "special",
      activationCondition: "A rerolled die shows a 1: the devil for the attuner's level appears, hostile to all creatures and especially to you",
      overrideActivation: true,
      noTemplate: true,
      noConsumeTargets: true,
      profileKeys: Felinobelix.DEVILS.map(([creature, min, max]) => ({ count: "1", name: srdCreatureKey(creature, false), level: { min, max } })),
      summons: {
        // the devil is hostile, so it keeps its own token disposition
        match: { proficiency: false, attacks: false, saves: false, disposition: false },
        bonuses: { ac: "", hp: "", attackDamage: "", saveDamage: "", healing: "" },
      },
      data: {
        range: { value: null, units: "spec", special: "Near you, at the GM's discretion", override: true },
        duration: { value: "", units: "perm", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const result: IDDBAdditionalActivity[] = [
      itemFeature("Reroll", {
        condition: "Whenever you roll a die, before the outcome is determined: roll another die of the same size and use either. A 1 on the new die summons the devil",
        charges: "1",
      }),
    ];
    if (rarityAtLeast(this.recordName, "legendary", "rare")) {
      result.push(itemFeature("Reroll Another", {
        activationType: "reaction",
        condition: "A creature you can see rolls a die: it rolls a second die of the same size, and you choose which to use. A 1 on the new die summons the devil",
        charges: "1",
        range: { value: "30", units: "ft" },
        targetCreature: true,
      }));
    }
    return result;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, rarityValue(this.recordName, { rare: "3", legendary: "6" }), [{ period: "dawn", type: "recoverAll" }]);
  }

}
