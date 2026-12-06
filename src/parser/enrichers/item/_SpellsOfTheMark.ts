import { itemFeature } from "./_ItemActivities";

/**
 * Casting a spell on your Spells of the Mark list through a dragonmark item (Exploring Eberron's
 * Channeling Wand and Dragonmark Reservoir), for charges equal to the spell's level. The list
 * depends on the attuner's dragonmark, so the spell is cast from the actor's own spellbook without a
 * slot, and this activity spends the charges: one, plus one per scaling step, up to the item's
 * highest spell level. The spellcasting ability is your Dragonmark feat's.
 */
export function spellOfTheMark(name: string, maxLevel: number, condition: string): IDDBAdditionalActivity {
  const cast = itemFeature(name, {
    condition: `${condition}. Scale to the spell's level; cast the spell from your spellbook without a spell slot, using your Dragonmark feat's spellcasting ability`,
    charges: "1",
  });
  foundry.utils.mergeObject(cast.overrides ?? {}, {
    addScalingMode: "amount",
    addScalingFormula: "1",
    addConsumptionScalingMax: `${maxLevel}`,
  });
  return cast;
}
