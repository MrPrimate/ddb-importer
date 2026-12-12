import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, attackPatch, damagePatch, rangePatch, spellcastingCheck } from "../../data/ActivityShapes";

/**
 * The summoned Grasping Vine's lash. The 2024 vine makes a melee spell attack that damages,
 * pulls and grapples (escape against the spell save DC). The 2014 vine deals no damage: the
 * creature it lashes makes a Dexterity saving throw or is pulled 20 feet toward it.
 */
export default class VineAttack extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return this.is2014 ? DDBEnricherData.ACTIVITY_TYPES.SAVE : DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    if (this.is2014) {
      return {
        name: "Lash",
        targetType: "creature",
        activationType: "bonus",
        noeffect: true,
        data: {
          range: rangePatch({ units: "ft", value: "30" }),
          save: activitySave({
            ability: ["dex"],
            calculation: "spellcasting",
          }),
          damage: damagePatch({ onSave: "none", parts: [] }),
        },
      };
    }
    return {
      targetType: "creature",
      activationType: "bonus",
      data: {
        range: rangePatch({ units: "ft", value: "30" }),
        attack: attackPatch({ ability: "", type: "melee", classification: "spell" }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              types: ["bludgeoning"],
            }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.is2014) return [];
    return [
      {
        init: {
          name: "Escape Check",
          type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        },
        build: {
          generateCheck: true,
          generateTarget: false,
          generateRange: false,
          checkOverride: spellcastingCheck("", ["acr", "ath"]),
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) return [];
    return [
      {
        noCreate: true,
        data: {
          img: "systems/dnd5e/icons/svg/statuses/grappled.svg",
        },
      },
    ];
  }
}
