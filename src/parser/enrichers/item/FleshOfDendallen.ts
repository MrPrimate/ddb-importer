import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemHeal, itemProperty, setItemCastDetails } from "./_ItemActivities";

/**
 * Flesh of Dendallen (The Griffon's Saddlebag: Book One): 6 charges, 1d4 + 2 back at dusk (DDB's). A
 * Bonus Action and a charge cast false life (DDB's cast). While Bloodied you regain 1d4 + your
 * Constitution modifier (minimum 1) Hit Points at the start of each turn, unless Unconscious or hurt by
 * Fire or Radiant damage since your last turn started (Festering Regeneration). Putting it on forces a
 * DC 20 Strength save (Fused to the Flesh): on a failure you are cursed, Undead as well as your type
 * and Vulnerable to Radiant damage (a Cursed effect), and removing it after costs 4d10 Necrotic damage
 * (Peel It Off).
 */
export default class FleshOfDendallen extends DDBEnricherData {

  static CURSE = "Fused to the Flesh";

  static CAST_CONDITION = "While wearing the shirt";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: FleshOfDendallen.CURSE,
      activationType: "special",
      activationCondition: "You put on the shirt for the first time: on a success you can remove it before the curse takes you. On a failure it fuses to your skin and can't be removed until you are targeted by remove curse; nonmagical clothing beneath it is destroyed",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: {
        // made as the shirt is first put on, before it can be attuned
        visibility: { requireMagic: false },
        save: { ability: ["str"], dc: { calculation: "", formula: "20" } },
        damage: { onSave: "none", parts: [] },
        duration: { value: "", units: "perm", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Festering Regeneration", DDBEnricherData.basicDamagePart({ customFormula: "1d4 + max(1, @abilities.con.mod)", types: ["healing"] }), {
        condition: "The start of each of your turns while you are Bloodied, unless you have the Unconscious condition or have taken Fire or Radiant damage since the start of your last turn",
        selfTarget: true,
      }),
      itemProperty("Peel It Off", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "You remove the shirt after being cursed by it",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, type: "necrotic" })],
        selfTarget: true,
        noeffect: true,
        // the curse comes with first wearing it, not with attunement
        data: { visibility: { requireMagic: false } },
      }),
      ...castFallbacks([{ spell: "False Life", charges: 1, activationType: "bonus", condition: FleshOfDendallen.CAST_CONDITION }]),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Flesh of Dendallen: Cursed",
      activityMatch: FleshOfDendallen.CURSE,
      changes: [DDBEnricherData.ChangeHelper.damageVulnerabilityChange("radiant")],
      options: {
        transfer: false,
        description: "Cursed: the shirt is fused to your flesh. You have the Undead creature type in addition to your own, and Vulnerability to Radiant damage.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { "False Life": { activation: { type: "bonus", value: 1, condition: FleshOfDendallen.CAST_CONDITION } } });
    dropCastFallbacks(this, ["False Life"]);
  }

}
