import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses, optinCheckAdvantage } from "./_ItemActivities";
import { damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Draconic Visage (Where Evil Lives): +1 AC and Draconic (DDB's). The mask's color, changed after a
 * long rest, sets its resistance and its extra damage type: one transfer resistance effect per color
 * on the mask, White enabled as the mask starts, and a long rest utility to switch them. The extra
 * 3d10 is one damage part of the color's type (DDB's five parts rolled all five), three times per dawn
 * on the item's uses. Advantage on Charisma checks to influence dragons is an AC5e opt-in.
 */
export default class DraconicVisage extends DDBEnricherData {

  static COLORS: Record<string, string> = {
    Black: "acid",
    Blue: "lightning",
    Green: "poison",
    Red: "fire",
    White: "cold",
  };

  static RECOLOR = "Change the Scales' Color";

  override get activity(): IDDBActivityData {
    return {
      name: "Draconic Damage",
      activationType: "special",
      activationCondition: "When you deal damage to a creature while wearing the mask: the extra damage is the type of the mask's color",
      overrideActivation: true,
      addItemConsume: true,
      data: {
        damage: damagePatch({
          // dnd5e defaults a multi-type part to its first type, so the starting White's cold leads
          parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 10, types: ["cold", ...Object.values(DraconicVisage.COLORS).filter((type) => type !== "cold")] })],
        }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(DraconicVisage.RECOLOR, {
        activationType: "longRest",
        condition: "When you finish a long rest: enable the new color's Scales effect on the mask and disable the previous one, and pick its type on the next Draconic Damage roll (a re-import resets the mask to White unless item effects are kept)",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      // on the mask, so the resistance follows wearing and attunement; the mask starts white
      ...Object.entries(DraconicVisage.COLORS).map(([color, damageType]) => ({
        name: `Draconic Visage: ${color} Scales`,
        options: {
          transfer: true,
          disabled: color !== "White",
          durationSeconds: null,
          expiry: null,
          description: `The mask's scales are ${color.toLowerCase()}: resistance to ${damageType} damage, and the mask's extra damage is ${damageType}. Enable only the current color's effect.`,
        },
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange(damageType)],
      })),
      ...optinCheckAdvantage(
        "Draconic Visage: Influence Dragons",
        ["cha"],
        "Charisma check made to influence a dragon",
        "Advantage on Charisma checks made to influence dragons.",
      ),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
