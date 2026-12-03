import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks, dropCastFallbacks, itemCast, itemCastSpellName, itemUses, optinSkillAdvantage, setItemCastDetails, shippedItemSpellNames,
} from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Wand of Shadows (Book of Ebon Tides): Advantage on Stealth checks against creatures that rely on
 * sight (an AC5e opt-in). Its 5 charges cast darkbolt (save DC 15) at 2nd level for 1 charge, one
 * level higher for each further charge (the cast's consumption scaling). It regains 1d6 + 1 at
 * midnight (a daily recovery); spending the last charge risks the wand on a d20.
 */
export default class WandOfShadows extends DDBEnricherData {

  static SPELL = "Darkbolt";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks([{ spell: WandOfShadows.SPELL, charges: 1, dc: 15, condition: "2nd level, one level higher for each additional charge" }])
        .map((fallback) => {
          // the extra charges for a higher level, as on the linked cast
          foundry.utils.mergeObject(fallback.overrides ?? {}, { addScalingMode: "amount", addScalingFormula: "", addConsumptionScalingMax: "5" });
          return fallback;
        }),
      ...(shippedItemSpellNames(this).includes(WandOfShadows.SPELL)
        ? []
        : [itemCast(WandOfShadows.SPELL, { charges: 1, dc: 15, level: 2 })]),
      lastChargeCheck(),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Wand of Shadows: Shadowed",
      "ste",
      "Stealth check against a creature that relies on sight",
      "Advantage on Dexterity (Stealth) checks against creatures that rely on sight.",
    );
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, [WandOfShadows.SPELL]);
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== WandOfShadows.SPELL) continue;
      // each further charge raises the spell a level, as dnd5e casts at the spell's level plus the scaling
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "itemUses", target: "", value: "1", scaling: { mode: "amount", formula: "1" } },
      ]);
      // the dialog's scaling value counts the base charge, so all 5 charges is a value of 5
      foundry.utils.setProperty(activity, "consumption.scaling", { allowed: true, max: "5" });
      foundry.utils.setProperty(activity, "spell.level", 2);
    }
    // a Darkbolt DDB ships with the wand comes without the wand's DC
    setItemCastDetails(this.data, { [WandOfShadows.SPELL]: { dc: 15 } });
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "5", [{ period: "day", type: "formula", formula: "1d6 + 1" }]);
  }

}
