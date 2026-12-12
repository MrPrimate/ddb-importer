import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, effectDurationPatch, enchantRestrictions, limitedUses } from "../../data/ActivityShapes";

export default class StrangeModifications extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Strange Modification: Arcane Conduit",
      targetType: "creature",
      activationType: "special",
      addActivityConsume: true,
      data: {
        uses: limitedUses({
          max: "1",
          period: "turnStart",
        }),
        damage: damagePatch({
          critical: true,
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "@abilities.int.mod",
              types: DDBEnricherData.allDamageTypes(),
            }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Strange Modification: Ferocity",
          type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
        },
        build: {
          generateActivation: true,
          generateDamage: false,
        },
        overrides: {
          data: {
            restrictions: enchantRestrictions({ allowMagical: true }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Strange Modification: Ferocity",
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange(`{} [Ferocity]`, 20, "name"),
          DDBEnricherData.ChangeHelper.overrideChange(`[["1d6[necrotic]", "necrotic"]]`, 20, "system.damage.parts"),
        ],
        activityMatch: "Strange Modification: Ferocity",
        data: {
          duration: effectDurationPatch({ value: null, units: null }),
        },
      },
    ];
  }

}
