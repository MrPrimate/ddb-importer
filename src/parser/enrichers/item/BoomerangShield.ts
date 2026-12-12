import DDBEnricherData from "../data/DDBEnricherData";
import { attackPatch, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Boomerang Shield (The Book of Many Things): a ranged weapon attack with the shield, 20/60 feet,
 * Strength (a second attack) or Dexterity, 1d6 slashing, returning to your hand after it hits or misses (proficient if
 * you are with shields). The parse made a damage roll with no activation.
 */
export default class BoomerangShield extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
      name: "Throw Shield",
      activationType: "action",
      activationCondition: "Long range 60 feet; it returns to your hand after it hits or misses; proficient if you are proficient with shields",
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: feetRange("20"),
        duration: instantDuration(),
        attack: attackPatch({ type: "ranged", classification: "weapon" }),
        damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "@mod", type: "slashing" })] }),
      },
    };
  }

  /** A shield's attack proficiency comes from the wielder's shield training: left for dnd5e to derive. */
  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.proficient", null);
      },
    };
  }

  /** Strength or Dexterity, your choice: dnd5e derives a ranged weapon attack's ability (Dexterity), so Strength is a second attack. */
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [{
      duplicate: true,
      overrides: {
        name: "Throw Shield (Strength)",
        data: { attack: attackPatch({ ability: "str", type: "ranged", classification: "weapon" }) },
      },
    }];
  }

}
