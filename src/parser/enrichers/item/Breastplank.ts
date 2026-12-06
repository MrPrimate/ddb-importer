import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";

/**
 * Breastplank (Heliana's Guide to Monster Hunting: Part 1), every armor record. Sticky Situation:
 * Disadvantage on checks to avoid or escape your grapple (described) and 1d10 acid (1d12 Rare and Very
 * Rare) to a creature you grapple at the start of each of its turns. Rare's Quick Grip grapples as a
 * Bonus Action; Very Rare's Tongue Lash pulls a creature within 15 feet (DC 16 Strength save, 1d6
 * bludgeoning and pulled 15 feet). DDB's parse folded the acid into the lash. Its unsuffixed record
 * reads as Uncommon.
 */
export default class Breastplank extends DDBEnricherData {

  get recordName(): string {
    return this.ddbParser?.originalName ?? this.name;
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const acid = rarityValue(this.recordName, { uncommon: 10, rare: 12, "very rare": 12 });
    const result = [
      itemProperty("Sticky Situation", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: acid, types: ["acid"] })],
        condition: "A creature you are grappling, at the start of each of its turns. Creatures have Disadvantage on checks to avoid or escape your grapple",
        noeffect: true,
      }),
    ];
    if (rarityAtLeast(this.recordName, "rare", "uncommon")) {
      result.push(itemFeature("Quick Grip", {
        activationType: "bonus",
        condition: "Attempt to grapple a creature",
        targetCreature: true,
        range: { value: "5", units: "ft" },
      }));
    }
    if (rarityAtLeast(this.recordName, "very rare", "uncommon")) {
      result.push(itemProperty("Tongue Lash", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], formula: "16" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["bludgeoning"] })],
        activationType: "bonus",
        condition: "A creature you can see within 15 feet: on a failure it is pulled up to 15 feet towards you, and if it ends within 5 feet you can try to grapple it as part of the Bonus Action. Huge or larger creatures succeed automatically",
        range: { value: "15", units: "ft" },
        noeffect: true,
      }));
    }
    return result;
  }

}
