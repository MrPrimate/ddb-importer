import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { specialRange } from "../data/ActivityShapes";

/**
 * Cloak of Spines (Humblewood Tales): AC 14 + your Dexterity modifier while you wear no armor (DDB's
 * formula, which would count with armor too). Once per dawn (DDB's use), a Reaction to a melee hit
 * reduces its damage by 2d4 and deals 2d4 piercing to the attacker; a hedge rolls 4d4 for both.
 */
export default class CloakOfSpines extends DDBEnricherData {

  static BLOCK = "Block and Retaliate";

  static CONDITION = "You are hit by a melee attack: the cloak blocks it, reducing its damage by";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: CloakOfSpines.BLOCK,
      activationType: "reaction",
      activationCondition: `${CloakOfSpines.CONDITION} 2d4`,
      overrideActivation: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: specialRange("The attacker"),
        damage: { parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, types: ["piercing"] })] },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(`${CloakOfSpines.BLOCK} (Hedge)`, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "reaction",
        condition: `A hedge: ${CloakOfSpines.CONDITION} 4d4`,
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 4, types: ["piercing"] })],
        range: { value: null, units: "spec", special: "The attacker" },
        charges: "1",
        noeffect: true,
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Cloak of Spines",
        changes: [DDBEnricherData.ChangeHelper.acUnarmoredFormulaAddChange("14 + @abilities.dex.mod")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Your AC becomes 14 + your Dexterity modifier while you wear no armor." },
      },
    ];
  }

}
