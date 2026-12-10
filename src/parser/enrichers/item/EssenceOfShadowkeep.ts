import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Essence of Shadowkeep (Where Evil Lives): necrotic resistance (DDB's) and an extra 1d6 necrotic on
 * the bearer's weapon attacks, a damage rule bonus while attuned. The parse made the dusk use a
 * 1d6 damage activity; it heals instead, once per dusk, for the damage dealt by a weapon hit, which
 * no formula knows, so it is 0 plus the amount entered as the situational bonus.
 */
export default class EssenceOfShadowkeep extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink the Wound",
      activationType: "special",
      activationCondition: "When you hit a creature with a weapon attack: regain hit points equal to the damage dealt (enter it as the situational bonus)",
      overrideActivation: true,
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }),
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "1", [{ period: "dusk", type: "recoverAll", formula: "" }]);
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Essence of Shadowkeep: Necrotic Weapon Attacks",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Your weapon attacks deal an extra 1d6 necrotic damage." },
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("damage", "1d6[necrotic]", {
            conditions: DDBEnricherData.ChangeHelper.WEAPON_ATTACK_FILTER,
          }),
        ],
      },
    ];
  }

}
