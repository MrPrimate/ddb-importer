import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * Until the end of its next turn the creature is immune to every damage type but psychic and has
 * advantage on all saving throws. Removing Poisoned and putting out fires happen at the cast and
 * are text, as is the immunity to other power word spells.
 */
export default class PowerWordShield extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({ type: "creature", count: "1", choice: false, special: "", override: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Power Word Shield",
        options: {
          expiry: "targetEnd",
          description: "Until the end of your next turn you are immune to all damage except psychic, have advantage on all saving throws, and other power word spells have no effect on you. If you were Poisoned, that condition is removed, and if you were aflame the fires are put out.",
        },
        changes: [
          ...DDBEnricherData.allDamageTypes(["psychic"]).map((type) => DDBEnricherData.ChangeHelper.damageImmunityChange(type)),
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("save"),
        ],
      },
    ];
  }

}
