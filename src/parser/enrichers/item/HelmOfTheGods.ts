import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, itemUses, shippedItemSpellNames } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Helm of the Gods (Mythic Odysseys of Theros): 3 charges regaining 1d3 at dawn, set here: DDB's
 * record has no limited use, and the parser reads charges from the text only when munching. You know whether a celestial or fiend is within 30 feet and where; the parsed utility for
 * that spent a charge. At the end of a long rest you pray to one god and store that god's spell in
 * the helm (Pray). Each god's spell is a cast here, 1 charge and save DC 13; only the stored one may
 * be cast. Nothing records the stored spell, so that is by hand: a per-spell gate would need an
 * enchantment per god, and the casts keep their spells' own activations (Hellish Rebuke's reaction). DDB ships no item spells.
 */
export default class HelmOfTheGods extends DDBEnricherData {

  static SPELLS = [
    "Protection from Evil and Good",
    "Sanctuary",
    "Inflict Wounds",
    "Guiding Bolt",
    "Heroism",
    "Goodberry",
    "Thunderous Smite",
    "Entangle",
    "Dissonant Whispers",
    "Hellish Rebuke",
    "Faerie Fire",
    "Lesser Restoration",
    "Charm Person",
    "Searing Smite",
    "Identify",
  ];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemFeature("Divine Awareness", {
        condition: "While wearing the helm, you know whether a celestial or fiend is within 30 feet of you and where, unless it is behind total cover",
        range: feetRange("30"),
      }),
      itemFeature("Pray", {
        activationType: "longRest",
        condition: "Pray to a god on the Helm of the Gods table and store that god's spell in the helm, replacing any stored spell",
      }),
      ...HelmOfTheGods.SPELLS
        .filter((spell) => !shipped.includes(spell))
        .map((spell) => itemCast(spell, { charges: 1, dc: 13 })),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
