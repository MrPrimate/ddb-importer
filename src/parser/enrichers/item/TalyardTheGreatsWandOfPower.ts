import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemHeal, setItemCastDetails } from "./_ItemActivities";

/**
 * Talyard the Great's Wand of Power (The Griffon's Saddlebag: Book One): 3 charges, 1d3 back at dusk,
 * casting heroism (1), lesser restoration (2) or thaumaturgy (0) (DDB's casts), only while you are drunk
 * and holding it, with a +3 spellcasting ability modifier: heroism's Temporary Hit Points are a flat 3
 * (Heroism: Temporary Hit Points, as the cast spell would read the caster's own modifier).
 */
export default class TalyardTheGreatsWandOfPower extends DDBEnricherData {

  static DRUNK = "While you are drunk and holding the wand (+3 spellcasting ability modifier)";

  static CASTS = [
    { spell: "Heroism", charges: 1 },
    { spell: "Lesser Restoration", charges: 2 },
    { spell: "Thaumaturgy" },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks(TalyardTheGreatsWandOfPower.CASTS.map((cast) => ({ ...cast, condition: TalyardTheGreatsWandOfPower.DRUNK }))),
      itemHeal("Heroism: Temporary Hit Points", DDBEnricherData.basicDamagePart({ customFormula: "3", types: ["temphp"] }), {
        activationType: "special",
        condition: "Heroism cast from the wand: at the start of each of the target's turns while the spell lasts, it gains the wand's +3 modifier in Temporary Hit Points, in place of the spell's own roll",
        range: { value: null, units: "spec", special: "The heroism target" },
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    const drunk = { activation: { type: "action" as const, value: 1, condition: TalyardTheGreatsWandOfPower.DRUNK } };
    setItemCastDetails(this.data, {
      "Heroism": { activation: { ...drunk.activation, condition: `${drunk.activation.condition}: use Heroism: Temporary Hit Points in place of the spell's own` } },
      "Lesser Restoration": drunk,
      "Thaumaturgy": drunk,
    });
    dropCastFallbacks(this, TalyardTheGreatsWandOfPower.CASTS.map((cast) => cast.spell));
  }

}
