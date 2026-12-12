import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { rarityAtLeast } from "./_RarityTier";
import { activityDuration, attackPatch, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Heliana's Guide to Monster Hunting (the item, Heliana's Guide to Monster Hunting: Part 1): Weapon of
 * the Learned is a simple melee weapon attack for 1d6 bludgeoning, proficient if you are proficient in
 * Arcana, History, Nature or Religion (the attack bonus adds the Proficiency Bonus then). Fantastic
 * Phalanges names a corpse's harvestable parts; Know Thy Enemy tells one fact (Very Rare two) about a
 * creature a minute after an object of its is placed in the book; Very Rare's Anatomiser gives
 * proficiency in a chosen skill for 24 hours after an hour's reading, once in 24 hours. DDB's parse
 * rolled the book's damage with no attack. Its unsuffixed record reads as Uncommon.
 */
export default class HelianasGuideToMonsterHunting extends DDBEnricherData {

  get recordName(): string {
    return this.ddbName;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Weapon of the Learned",
      activationType: "action",
      activationCondition: "You are proficient with it if you are proficient in Arcana, History, Nature or Religion (added to the attack bonus)",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        // equipment has no weapon proficiency, so the bonus adds it when any of the four skills is
        // proficient; the item's own term is taken off, as in ACTOR_PROF_ATTACK_BONUS (_ItemActivities)
        attack: attackPatch({
          ability: "str",
          bonus: "min(1, floor(max(@skills.arc.value, @skills.his.value, @skills.nat.value, @skills.rel.value))) * @attributes.prof - @item.prof.flat",
          type: "melee",
          classification: "weapon",
        }),
        range: feetRange("5"),
        duration: instantDuration(),
        damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "@mod", types: ["bludgeoning"] })] }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const veryRare = rarityAtLeast(this.recordName, "very rare", "uncommon");
    const result = [
      itemFeature("Fantastic Phalanges", {
        activationType: "action",
        condition: "The book opens to the corpse nearest to it: you learn all its harvestable parts and their Component DCs",
      }),
      itemFeature("Know Thy Enemy", {
        activationType: "action",
        condition: `Place an object that belonged to a creature in the book: a minute later it tells you ${veryRare ? "two pieces" : "one piece"} of information about the creature (GM's choice). More objects from the same creature tell nothing more`,
      }),
    ];
    if (veryRare) {
      result.push(itemFeature("Anatomiser", {
        activationType: "hour",
        condition: "Read the book for an hour: you gain proficiency in Arcana, Investigation, Nature, Medicine, Religion or Survival (your choice) for 24 hours",
        period: "day",
        duration: activityDuration({ units: "hour", value: "24" }),
      }));
    }
    return result;
  }

  // dnd5e counts NPCs proficient with any equipment; the book is set not proficient so the sheet
  // shows the skill-based term as the attack's only proficiency
  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.proficient", 0);
      },
    };
  }

}
