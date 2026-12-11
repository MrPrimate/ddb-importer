import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature, itemProperty } from "./_ItemActivities";
import { activityActivation, instantDuration } from "../data/ActivityShapes";

/**
 * Lash of the Spelldrinker (The Griffon's Saddlebag: Book Two, attunement by a spellcaster): a +1
 * whip (DDB's) the attuned wielder is proficient with (a whip proficiency effect) and can use as a
 * spellcasting focus. Attacking with the spellcasting ability modifier instead of Strength or
 * Dexterity is optional, so it is a Spellcasting Attack beside the weapon's own, and the reaction
 * comes in both forms. When a hostile creature within reach casts a spell, a reaction
 * attack (Spelldrinker Lash) on a hit calls for a save with the caster's spellcasting ability
 * against your spell save DC (Drink the Spell): on a failure you learn its highest remaining spell
 * slot level and it takes that much extra force damage, entered as the situational bonus. You can
 * then recover an expended spell slot of up to that level, 3rd at most, once per dusk (the whip's
 * use, DDB's).
 */
export default class LashOfTheSpelldrinker extends DDBEnricherData {

  static DRINK = "Drink the Spell";

  static LASH_CONDITION = "A hostile creature within the whip's reach casts a spell: on a hit, it makes the Drink the Spell save";

  // DDB's custom "Whip" weapon proficiency: the whip's own base item instead, on an effect that
  // lapses with the attunement. It also covers any other whip while attuned, the lesser error next
  // to the item's own proficiency flag, which would hold unattuned too
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Lash of the Spelldrinker: Proficiency",
        options: { description: "While attuned to the whip, you are proficient with it." },
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("whip", 20, "system.traits.weaponProf.value")],
      },
    ];
  }

  /** A whip attack using the spellcasting modifier or the weapon's own, hidden while unattuned. */
  static attack(name: string, activationType: TActivationCost, condition: string, spellcasting: boolean): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      // the factory leaves attacks visible unattuned, as weapon swings; these are the whip's magic
      requireMagic: true,
      data: { damage: { includeBase: true, parts: [] } },
    }, {
      generateAttack: true,
      generateRange: false,
      generateTarget: false,
      ...(spellcasting ? { attackData: { ability: "spellcasting" } } : {}),
      activationOverride: activityActivation({ type: activationType, value: 1, condition }),
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const recover = itemFeature("Recover a Spell Slot", {
      condition: "When a creature takes force damage from Drink the Spell: recover an expended spell slot of a level up to the force damage dealt, 3rd level at most. Pick a level with an expended slot (dnd5e does not stop a full level going over its maximum); Pact Magic slots are restored by hand",
      charges: "1",
    });
    foundry.utils.mergeObject(recover.overrides as object, {
      additionalConsumptionTargets: [{ type: "spellSlots", target: "1", value: "-1", scaling: { mode: "level", formula: "" } }],
      addConsumptionScalingMax: "3",
    });
    return [
      LashOfTheSpelldrinker.attack("Spellcasting Attack", "action", "Use your spellcasting ability modifier for the attack and damage rolls", true),
      LashOfTheSpelldrinker.attack("Spelldrinker Lash", "reaction", LashOfTheSpelldrinker.LASH_CONDITION, false),
      LashOfTheSpelldrinker.attack("Spelldrinker Lash (Spellcasting)", "reaction", `${LashOfTheSpelldrinker.LASH_CONDITION}. Uses your spellcasting ability modifier`, true),
      itemProperty(LashOfTheSpelldrinker.DRINK, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["int", "wis", "cha"], calculation: "spellcasting" },
        // the damage is the level of its highest remaining spell slot, which only the GM knows
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["force"] })],
        condition: "Spelldrinker Lash hits: the creature saves with its spellcasting ability. On a failure you learn the level of its highest remaining spell slot and it takes that much extra force damage (enter it as the situational bonus)",
        range: { value: null, units: "spec", special: "The creature hit" },
        noeffect: true,
        data: { duration: instantDuration() },
      }),
      recover,
    ];
  }

}
