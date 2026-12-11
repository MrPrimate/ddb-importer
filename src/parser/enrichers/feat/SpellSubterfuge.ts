import DDBEnricherData from "../data/DDBEnricherData";
import { chosenAbility } from "./_ChosenAbility";
import { limitedUses } from "../data/ActivityShapes";

const ABILITIES = [
  { key: "int", label: /intelligence/i },
  { key: "wis", label: /wisdom/i },
  { key: "cha", label: /charisma/i },
];

/**
 * Arcana Unleashed general feat. Shrouding Spells: Dash and Hide as one bonus action after casting
 * an action spell with a slot, as many times per long rest as the modifier of the score the feat
 * raised (DDB records no uses). Without a recorded pick the spellcasting modifier stands in, since
 * the feat can only raise a spellcasting score. Sneaky Casting is text only.
 */
export default class SpellSubterfuge extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Shrouding Spells",
      targetType: "self",
      activationType: "bonus",
      activationCondition: "After you cast a spell with a casting time of an action using a spell slot: take the Dash and Hide actions",
      addItemConsume: true,
    };
  }

  static usesMax(abilityKey?: string): string {
    return abilityKey ? `@abilities.${abilityKey}.mod` : "@attributes.spell.mod";
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: SpellSubterfuge.usesMax(chosenAbility(this, ABILITIES)?.key),
        spent: null,
        period: "lr",
      }),
    };
  }

}
