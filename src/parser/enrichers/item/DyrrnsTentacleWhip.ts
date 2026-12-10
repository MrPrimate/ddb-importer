import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Dyrrn's Tentacle Whip: +2 and an extra 1d6 psychic on a hit (DDB's modifiers, on the attack).
 * Attacks with it against aberrations have Disadvantage: with AC5e a condition on this whip's
 * attacks. Rolling a 20 stuns the target until the end of its next turn: the Stunning Lash
 * utility offers the condition. The attack loses the turn duration the parser read from that
 * sentence. Sheathing it in your arm (a bonus action) is narrative.
 */
export default class DyrrnsTentacleWhip extends DDBEnricherData {

  static STUN = "Stunning Lash";

  override get activity(): IDDBActivityData {
    return { data: { duration: activityDuration({ units: "", value: null }) } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(DyrrnsTentacleWhip.STUN, {
        targetCreature: true,
        effects: true,
        condition: "When you roll a 20 on the d20 for an attack roll with the whip",
        range: { value: "10", units: "ft" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Dyrrn's Tentacle Whip: Stunned",
        activityMatch: DyrrnsTentacleWhip.STUN,
        statuses: ["Stunned"],
        options: { transfer: false, durationSeconds: null, expiry: "targetEnd", description: "Stunned until the end of its next turn." },
      },
      {
        name: "Dyrrn's Tentacle Whip: Aberrant Aversion",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(
            `${helper.ac5eSelfItemCondition()} && opponentActor.creatureType.includes('aberration')`,
            20,
            "flags.automated-conditions-5e.attack.disadvantage",
          ),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Attack rolls with the whip against aberrations have Disadvantage." },
      },
    ];
  }

}
