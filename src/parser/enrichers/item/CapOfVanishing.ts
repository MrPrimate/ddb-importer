import DDBEnricherData from "../data/DDBEnricherData";
import { selfRange, targetPatch } from "../data/ActivityShapes";

/**
 * Cap of Vanishing (Stranger Things: Welcome to the Hellfire Club): 3 charges back at dawn (read from the text);
 * a Magic action and a charge make you Invisible for 10 minutes, ending early if the cap is removed or
 * after you attack, deal damage or cast a spell (by hand).
 */
export default class CapOfVanishing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Vanish",
      activationType: "action",
      activationCondition: "While wearing the cap",
      data: {
        range: selfRange(),
        target: targetPatch({ type: "self", count: "", choice: false, special: "", override: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Vanished",
        statuses: ["Invisible"],
        activityMatch: "Vanish",
        // with DAE and midi the invisibility also ends on an attack, a spell or dealt damage
        daeSpecialDurations: ["1Attack", "1Spell", "DamageDealt"],
        options: {
          transfer: false,
          durationSeconds: 600,
          description: "Ends early if the cap is removed, or immediately after you make an attack roll, deal damage, or cast a spell.",
        },
      },
    ];
  }

}
