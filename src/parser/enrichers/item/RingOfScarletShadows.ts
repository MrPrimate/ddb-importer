import DDBEnricherData from "../data/DDBEnricherData";
import SoulbinderItem from "./_SoulbinderItem";
import { itemActivity, itemFeature, optinSkillAdvantage } from "./_ItemActivities";
import { actionActivation, damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ring of Scarlet Shadows, a Soulbinder's item (Flee, Mortals!): darkvision 60 feet (DDB's) and
 * Advantage on Stealth checks to hide. A bonus action extends a shadow blade wielded as a shortsword
 * dealing necrotic damage; a shortsword is finesse and dnd5e gives a non-weapon item's melee attack
 * Strength alone, so the blade has an attack for each ability. A trinket is never proficient on its
 * own, so the ring is marked proficient, as nearly every wielder of a shortsword is. Plus the
 * Soulbinder curse.
 */
export default class RingOfScarletShadows extends SoulbinderItem {

  static BLADE = "Shadow Blade";

  /** The blade's attack with one of a shortsword's two abilities. */
  static bladeAttack(ability: "str" | "dex", label: string): IDDBAdditionalActivity {
    return itemActivity(`${RingOfScarletShadows.BLADE} (${label})`, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      // the blade exists only through the ring's magic; dnd5e leaves attacks visible without it
      requireMagic: true,
      data: {
        duration: instantDuration(),
        damage: damagePatch({
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "@mod", types: ["necrotic"] })],
        }),
      },
    }, {
      generateAttack: true,
      generateDamage: true,
      attackData: { ability, type: "melee", classification: "weapon" },
      activationOverride: actionActivation("While the shadow blade is extended: attack as with a shortsword (the ring counts as proficient; clear that on the ring for a wearer not proficient with shortswords)"),
      rangeOverride: feetRange("5"),
      targetOverride: targetPatch({
        type: "creature",
        count: "1",
        template: templatePatch(),
        override: true,
      }),
    });
  }

  override get soulbinderActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(`Extend ${RingOfScarletShadows.BLADE}`, {
        activationType: "bonus",
        condition: "From the hand wearing the ring; you can't drop it or hold anything else in that hand, and a bonus action dismisses it",
      }),
      RingOfScarletShadows.bladeAttack("str", "Strength"),
      RingOfScarletShadows.bladeAttack("dex", "Dexterity"),
    ];
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { proficient: 1 } } };
  }

  override get soulbinderEffects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Ring of Scarlet Shadows: Hiding",
      "ste",
      "Stealth check made to hide",
      "Advantage on Dexterity (Stealth) checks made to hide.",
    );
  }

}
