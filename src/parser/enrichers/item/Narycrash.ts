import DDBEnricherData from "../data/DDBEnricherData";
import SystemHelpers from "../../../lib/SystemHelpers";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Narycrash (Dragonlance: Shadow of the Dragon Queen), a balloon parachute: when you fall while wearing
 * it, a reaction deploys it (its use, kept spent across a re-import, refilled by hand when repacked);
 * you descend 60 feet a round and take no falling damage (falling immunity on dnd5e 6.1, as the
 * Feather Token), but at 10 feet from the ground a d20 of 5 or less means it gives out.
 */
export default class Narycrash extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Deploy Parachute",
      activationType: "reaction",
      activationCondition: "When you fall while wearing it; roll when 10 feet from the ground: on 5 or less it gives out and you fall normally",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you land"),
        roll: { prompt: false, visible: true, formula: "1d20", name: "Parachute Check" },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Narycrash: Parachute",
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Descending 60 feet a round and taking no falling damage. At 10 feet from the ground roll the Parachute Check: on 5 or less the parachute gives out and you fall normally. Remove this effect when you land or it gives out.",
      },
      changes: SystemHelpers.dnd5eSupports("fallingResistance")
        ? [DDBEnricherData.ChangeHelper.damageImmunityChange("falling")]
        : [],
    }];
  }

  override get override(): IDDBOverrideData {
    return { retainUseSpent: true };
  }

}
