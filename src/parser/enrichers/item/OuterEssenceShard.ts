import DDBEnricherData from "../data/DDBEnricherData";
import { essenceRollActivity, INSTANT_DURATION, METAMAGIC_CONDITION, ROUND_DURATION } from "./_PlanarShard";

/**
 * Outer Essence Shard (Tasha's Cauldron of Everything), the root and one record per essence; each
 * property fires when you use a Metamagic option. Lawful: end charmed, blinded, deafened,
 * frightened, poisoned or stunned on you or a creature within 30 feet. Chaotic: a creature the spell
 * damages has Disadvantage on attack rolls and ability checks until the start of your next turn.
 * Good: you or a creature within 30 feet gains 3d6 temporary hit points. Evil: a creature the spell
 * damages takes an extra 3d6 necrotic damage. The root rolls for the essence (the parser built the
 * Evil damage there).
 */
export default class OuterEssenceShard extends DDBEnricherData {

  get essence(): string | null {
    const name = this.ddbParser.originalName;
    return name.includes(",") ? (name.split(",").pop() ?? "").trim() : null;
  }

  override get type(): IDDBActivityType | null {
    switch (this.essence) {
      case "Good": return DDBEnricherData.ACTIVITY_TYPES.HEAL;
      case "Evil": return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
      default: return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
    }
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  /** One creature at the given range, the parsed area and count replaced. */
  static creatureData(range: I5eActivity["range"]): Partial<I5eActivity> {
    return {
      range,
      target: {
        override: true,
        affects: { type: "creature", count: "1", choice: false, special: "" },
        template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "" },
      } as I5eActivity["target"],
    };
  }

  override get activity(): IDDBActivityData {
    const within30 = OuterEssenceShard.creatureData({ value: "30", units: "ft", special: "", override: true } as I5eActivity["range"]);
    const damagedBySpell = OuterEssenceShard.creatureData(
      { value: null, units: "spec", special: "A creature that takes damage from the spell", override: true } as I5eActivity["range"],
    );
    const creature = { targetType: "creature" as const, noTemplate: true };
    switch (this.essence) {
      case "Lawful":
        return {
          ...creature,
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
          name: "Lawful",
          activationType: "special",
          activationCondition: `${METAMAGIC_CONDITION}: end charmed, blinded, deafened, frightened, poisoned or stunned on yourself or a creature you can see`,
          data: { ...within30, duration: INSTANT_DURATION },
        };
      case "Chaotic":
        return {
          ...creature,
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
          name: "Chaotic",
          activationType: "special",
          activationCondition: `${METAMAGIC_CONDITION}: a creature that takes damage from the spell has Disadvantage on attack rolls and ability checks before the start of your next turn`,
          data: { ...damagedBySpell, duration: ROUND_DURATION },
        };
      case "Good":
        return {
          ...creature,
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
          name: "Good",
          activationType: "special",
          activationCondition: `${METAMAGIC_CONDITION}: you or one creature of your choice that you can see`,
          data: {
            ...within30,
            healing: DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["temphp"] }),
            duration: INSTANT_DURATION,
          },
        };
      case "Evil":
        return {
          ...creature,
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
          name: "Evil",
          activationType: "special",
          activationCondition: `${METAMAGIC_CONDITION}: a creature that takes damage from the spell takes the extra damage`,
          data: {
            ...damagedBySpell,
            damage: { parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["necrotic"] })] },
            duration: INSTANT_DURATION,
          },
        };
      default:
        return essenceRollActivity();
    }
  }

  override get effects(): IDDBEffectHint[] {
    if (this.essence !== "Chaotic") return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Chaotic Essence",
      activityMatch: "Chaotic",
      options: { transfer: false, expiry: "sourceStart" },
      changes: [
        helper.disadvantageAttackChange(),
        // per ability: the actor-level check mode does nothing on an actor with no stored rolls.ability
        ...["str", "dex", "con", "int", "wis", "cha"].map((ability) => helper.disadvantageAbilityCheckChange(ability)),
      ],
    }];
  }

}
