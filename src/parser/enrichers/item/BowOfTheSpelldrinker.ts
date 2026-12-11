import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, itemUses } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Bow of the Spelldrinker (The Griffon's Saddlebag: Book Two), every bow and crossbow record: DDB's
 * extra 1d4 force on every hit. Once per short or long rest, when you see a creature within 60 feet
 * casting a spell, your reaction draws on your life force: you take 30 force damage that can't be
 * reduced or prevented, a spell of 5th level or lower fails, and the caster makes a DC 16 save with
 * its spellcasting ability, taking 30 force (half on a success).
 */
export default class BowOfTheSpelldrinker extends WeaponProperties {

  static COUNTER = "Drink the Spell";

  static BACKLASH = "Life Force Cost";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(BowOfTheSpelldrinker.COUNTER, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["int", "wis", "cha"], dc: "16" },
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "30", types: ["force"] })],
        onSave: "half",
        activationType: "reaction",
        condition: "When you see a creature within 60 feet casting a spell while holding the bow: a spell of 5th level or lower fails. The save uses the caster's spellcasting ability; take the Life Force Cost",
        range: feetRange("60"),
        charges: "1",
        noeffect: true,
      }),
      itemProperty(BowOfTheSpelldrinker.BACKLASH, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "30", types: ["force"] })],
        condition: "When you use Drink the Spell: this damage can't be reduced or prevented",
        selfTarget: true,
        noeffect: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    // the life force spent can't be reduced or prevented
    return DDBEnricherData.ignoreDamageReductionEffect("Bow of the Spelldrinker: Life Force Cost", "force", {
      conditions: this.selfActivityFilter(BowOfTheSpelldrinker.BACKLASH),
    });
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "sr", type: "recoverAll" }]);
  }

}
