import DDBEnricherData from "../../data/DDBEnricherData";
import { effectDurationPatch } from "../../data/ActivityShapes";

export default class RadiantSoul extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Damage bonus",
      noeffect: true,
      activationType: "special",
      activationCondition: "1/turn. Damage someone with a radiant or fire",
      damageParts: [
        DDBEnricherData.basicDamagePart({
          bonus: "@abilities.cha.mod",
          types: ["radiant", "fire"],
        }),
      ],
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Radiant Soul (Automation)",
        options: {
          transfer: true,
          durationSeconds: null,
        },
        midiOnly: true,
        damageBonusMacroChanges: [
          { macroType: "feat", macroName: "radiantSoul.js", document: this.data },
        ],
        data: {
          duration: effectDurationPatch({ value: null, expiry: null, expired: null }),
        },
      },
    ];
  }

  override get itemMacro(): IDDBItemMacro {
    return {
      type: "feat",
      name: "radiantSoul.js",
    };
  }

}
