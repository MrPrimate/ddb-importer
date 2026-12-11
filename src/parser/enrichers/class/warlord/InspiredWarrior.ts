import _Warlord from "./_Warlord";
import { limitedUses } from "../../data/ActivityShapes";

/**
 * Paragon's Presence level 11. Once per turn, when an ally within 30 feet takes or deals damage,
 * the warlord gains a d4 for a pool of at most the Charisma modifier (minimum 1) dice; until the
 * end of their next turn they can add any number of them to damage they deal. The feature's uses
 * count the d4s held: they start empty, "Gain d4" adds one, the damage roll spends them.
 */
export default class InspiredWarrior extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.DAMAGE;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You deal damage",
      targetType: "enemy",
      targetCount: 1,
      noTemplate: true,
      rangeType: "spec",
      addItemConsume: true,
      addScalingMode: "amount",
      addConsumptionScalingMax: "@item.uses.value",
      data: {
        damage: {
          onSave: "none",
          parts: [
            _Warlord.basicDamagePart({
              customFormula: "(@scaling)d4",
              types: _Warlord.allDamageTypes(),
            }),
          ],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Gain d4",
          type: _Warlord.ACTIVITY_TYPES.UTILITY,
          id: "utilInspWarGain1",
        },
        build: {
          generateConsumption: false,
          generateActivation: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "Once per turn, an ally within 30 feet takes or deals damage",
          },
        },
        overrides: {
          targetType: "self",
          rangeSelf: true,
          noTemplate: true,
          noConsumeTargets: true,
          additionalConsumptionTargets: [
            { type: "itemUses", target: "", value: "-1", scaling: { mode: "", formula: "" } },
          ],
        },
      },
    ];
  }

  override get override(): IDDBOverrideData | null {
    if (this.isAction) return null;
    // spent must equal max for an empty pool (dnd5e adds a gain to spent unclamped), so a character
    // import takes the numeric cap from its Charisma; the munched copy keeps the formula and starts
    // at 20, settling on the first rest. The dice last until the end of the next turn at most, so a
    // re-import starts empty again.
    const cha = this.charismaModifier;
    const cap = cha === null ? null : Math.max(1, cha);
    return {
      uses: limitedUses({
        max: cap === null ? "max(1, @abilities.cha.mod)" : `${cap}`,
        spent: cap ?? 20,
        period: "sr",
        type: "loseAll",
      }),
    };
  }

}
