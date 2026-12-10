import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, setItemCastDetails } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Salamander Flame Gauntlets (The Griffon's Saddlebag: Book Two): your unarmed strikes with your hands
 * deal an extra 1d4 fire (a damage rule on unarmed strikes, which also covers kicks: turn the effect
 * off for those). A bonus action casts flame blade at 4th level without concentration, using your
 * spellcasting ability or Strength or Dexterity (set by hand); while holding the blade, an action
 * makes a ranged spell attack with it out to 30 feet for 4d6 fire (Fiery Spear, with your spellcasting
 * ability, hidden until attuned). DDB's bare damage activity is replaced.
 */
export default class SalamanderFlameGauntlets extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Fiery Spear", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationCondition: "While holding the fiery blade of flame blade cast from the gauntlets: the blade becomes a spear for this attack, then reforms in your hand. If you chose Strength or Dexterity for the spell, use that ability for this attack instead (adjust the roll by hand)",
        overrideActivation: true,
        targetType: "creature",
        targetCount: "1",
        data: {
          attack: { ability: "spellcasting", type: { value: "ranged", classification: "spell" } },
          range: { value: "30", units: "ft", special: "", override: true },
          duration: instantDuration(),
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["fire"] })] },
          // attacks stay visible unattuned by default (a magic weapon still swings); this one is the gauntlets' magic
          visibility: { requireMagic: true },
        } as Partial<I5eActivity>,
      }, {
        generateAttack: true,
        generateDamage: true,
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["fire"] })],
        generateRange: false,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Salamander Flame Gauntlets",
        // unarmed only: UNARMED_FILTER also matches natural weapons (bites, horns), which aren't hands
        changes: [helper.ruleBonusChange("damage", "1d4[fire]", { conditions: { k: "roll.attack.classification", o: "exact", v: "unarmed" } })],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Your unarmed strikes with your hands deal an extra 1d4 fire damage to any target they hit.",
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    // dnd5e takes an attack's proficiency from its item, and no armor proficiency covers a trinket
    if (this.data.type === "equipment") foundry.utils.setProperty(this.data, "system.proficient", 1);
    setItemCastDetails(this.data, {
      "Flame Blade": {
        activation: {
          type: "bonus",
          value: 1,
          condition: "Use your spellcasting ability, or your choice of Strength or Dexterity, as the spell's ability",
        },
        level: 4,
        ignoreProperties: ["concentration"],
      },
    });
  }

}
