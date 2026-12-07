import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemFeature, itemUses, setItemCastCharges } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Wand of Merriment (The Griffon's Saddlebag: Book Two): 10 charges (holly berries), 1d6 + 4 back at
 * dawn, which DDB leaves without uses. Attuned, +2 to Charisma checks and saves: DDB's effect has the
 * save bonus but raises the Charisma score for the checks, so that change becomes the check bonus.
 * An action and charges cast create food and water (3), goodberry (1), Tasha's hideous laughter (1)
 * or Otto's irresistible dance (6), save DC 16; DDB ships no casts and its text has lost the first
 * spell's name, so the casts are built here and the description is not read for spells. Dashing
 * through the Snow (a bonus action and 2 charges: Dash, ignoring ice and snow difficult terrain,
 * without provoking opportunity attacks) and Festive (an action and 1 charge: up to a gallon of water
 * becomes a mild drink). The d20 after the last charge: on a 1 the wand becomes a common one.
 */
export default class WandOfMerriment extends DDBEnricherData {

  static CASTS = [
    { spell: "Create Food and Water", charges: 3 },
    { spell: "Goodberry", charges: 1 },
    { spell: "Tasha's Hideous Laughter", charges: 1, dc: 16 },
    { spell: "Otto's Irresistible Dance", charges: 6, dc: 16 },
  ];

  override get noDescriptionSpells(): boolean {
    return true;
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...WandOfMerriment.CASTS.map((cast) => itemCast(cast.spell, cast)),
      ...castFallbacks(WandOfMerriment.CASTS.map((cast) => ({ ...cast, condition: "While holding the wand" }))),
      itemFeature("Dashing through the Snow", {
        activationType: "bonus",
        charges: "2",
        condition: "While holding the wand: take the Dash action, ignoring difficult terrain created by ice or snow; this movement doesn't provoke opportunity attacks",
      }),
      itemFeature("Festive", {
        activationType: "action",
        charges: "1",
        condition: "Wave the wand over up to 1 gallon of water: it becomes a weak, pleasant-tasting alcoholic beverage",
      }),
      lastChargeCheck("After spending the last charge; on a 1, the wand becomes a common wand without attunement: 1 charge back at dawn, and only the Festive property (adjust it manually)"),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, WandOfMerriment.CASTS);
    dropCastFallbacks(this, WandOfMerriment.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "10", [{ period: "dawn", type: "formula", formula: "1d6 + 4" }]),
      func: ({ enricher }) => {
        // DDB's +2 to Charisma checks arrives as a +2 to the Charisma score
        for (const effect of (enricher.data.effects ?? []) as I5eEffectData[]) {
          if (effect.name !== enricher.data.name) continue;
          const changes = (foundry.utils.getProperty(effect, "system.changes") ?? []) as IActiveEffectChangeData[];
          const score = changes.findIndex((change) => change.key === "system.abilities.cha.value");
          if (score === -1) continue;
          changes[score] = DDBEnricherData.ChangeHelper.unsignedAddChange("2", 20, "system.abilities.cha.check.roll.bonus");
          foundry.utils.setProperty(effect, "system.changes", changes);
        }
      },
    };
  }

}
