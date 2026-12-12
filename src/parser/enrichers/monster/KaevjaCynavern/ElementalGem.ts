import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { linkMonsterSummons, monsterSummonData } from "../_MonsterSummons";
import { limitedUses } from "../../data/ActivityShapes";

/**
 * Breaking a yellow elemental gem summons an earth elemental, as the item does. The text names the
 * creature without the tag or arrival wording the shared summon reader trusts, so the summon is
 * built here from the Earth Elemental.
 */
export default class ElementalGem extends _MonsterFeatureSupport {

  get creatures(): { name: string; count: string; ddbId: number }[] {
    if (!(/\bbreaks the elemental gem, summoning an earth elemental\b/i).test(this.text)) return [];
    return [{ name: "Earth Elemental", count: "1", ddbId: this.is2024 ? 5194980 : 16853 }];
  }

  override get type(): IDDBActivityType | null {
    return this.creatures.length > 0 ? _MonsterFeatureSupport.ACTIVITY_TYPES.SUMMON : null;
  }

  override get activity(): IDDBActivityData | null {
    const creatures = this.creatures;
    if (creatures.length === 0) return null;
    return {
      noTemplate: true,
      noeffect: true,
      addItemConsume: true,
      activationType: "action",
      activationCondition: "Breaks the elemental gem, which is used up",
      data: monsterSummonData({ creatures }),
    };
  }

  /** One gem, broken once. */
  override get override(): IDDBOverrideData | null {
    if (this.creatures.length === 0) return null;
    return { uses: limitedUses({ max: "1" }) };
  }

  override async cleanup(): Promise<void> {
    const creatures = this.creatures;
    if (creatures.length > 0) await linkMonsterSummons(this.data, creatures, this.is2024);
  }

}
