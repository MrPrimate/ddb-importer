import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, damagePatch, feetRange } from "../data/ActivityShapes";

/**
 * Helm of Perfect Potential (Bigby Presents: Glory of the Giants), an artifact: Advantage on
 * Deception and Insight checks (DDB's); its random properties stay in the description. Arrow of
 * Elemental Havoc, a bonus action at will: a creature within 90 feet makes a DC 20 Dexterity save,
 * 4d6 acid, cold, fire, lightning or thunder damage (your choice) or half on a success (the parsed
 * save, which spent a charge). 6 charges, 1d6 regained at dawn (kept spent across a re-import),
 * for its spells at DC 20, each cast as an action: elemental weapon (1), call lightning (2), wall of fire (3), conjure
 * elemental (4) and tsunami (5). The casts are DDB's item spells or the ones read from the
 * description.
 */
export default class HelmOfPerfectPotential extends DDBEnricherData {

  static CASTS = [
    { spell: "Elemental Weapon", charges: 1, dc: 20 },
    { spell: "Call Lightning", charges: 2, dc: 20 },
    { spell: "Wall of Fire", charges: 3, dc: 20 },
    { spell: "Conjure Elemental", charges: 4, dc: 20 },
    { spell: "Tsunami", charges: 5, dc: 20 },
  ];

  override get activity(): IDDBActivityData {
    return {
      name: "Arrow of Elemental Havoc",
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      data: {
        range: feetRange("90"),
        damage: damagePatch({
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["acid", "cold", "fire", "lightning", "thunder"] })],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d6" }]);
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, HelmOfPerfectPotential.CASTS);
    // "As an action": conjure elemental and tsunami take a minute as spells
    const action = { activation: actionActivation() };
    setItemCastDetails(this.data, { "Conjure Elemental": action, "Tsunami": action });
  }

}
