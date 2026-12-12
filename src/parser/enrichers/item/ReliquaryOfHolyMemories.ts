import DDBEnricherData from "../data/DDBEnricherData";
import { ACTOR_PROF_ATTACK_BONUS, itemFeature } from "./_ItemActivities";
import { rarityValue } from "./_RarityTier";
import { attackPatch, damagePatch, durationPatch, rangePatch } from "../data/ActivityShapes";

/**
 * Reliquary of Holy Memories (The Griffon's Saddlebag: Book Two): one record per rarity and DDB's root.
 * It can be used as a magic mace (Mace Strike, 1d6 bludgeoning). While attuned you can prepare one
 * additional spell per bone it holds: 1 or 2 (uncommon), 3 (rare), 4 (very rare) or 5 (legendary),
 * added to your class's prepared spells by hand. DDB's utility is replaced.
 */
export default class ReliquaryOfHolyMemories extends DDBEnricherData {

  get bones(): string {
    return rarityValue(this.ddbName, { uncommon: "1 or 2", rare: "3", "very rare": "4", legendary: "5" });
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Mace Strike",
      targetType: "creature",
      targetCount: 1,
      activationType: "action",
      activationCondition: "Using the rod as a magic mace",
      noConsumeTargets: true,
      noTemplate: true,
      noeffect: true,
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "@mod", types: ["bludgeoning"] }),
      ],
      data: {
        // a rod record has no weapon proficiency of its own; the cleric or paladin it needs is proficient with maces
        attack: attackPatch({
          ability: "str",
          bonus: ACTOR_PROF_ATTACK_BONUS,
          type: "melee",
          classification: "weapon",
        }),
        damage: damagePatch({ includeBase: false }),
        range: rangePatch({ units: "ft", value: "5", override: true }),
        duration: durationPatch({ units: "inst", value: "", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Holy Memories", {
        activationType: "special",
        condition: `While attuned: you can prepare ${this.bones} additional spells (one per bone in the reliquary, up to 5); add them to your class's prepared spell count by hand`,
      }),
    ];
  }

}
