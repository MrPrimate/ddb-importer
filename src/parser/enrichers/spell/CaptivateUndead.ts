import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * An Undead that fails the Charisma save is Charmed (even if immune) and Friendly for the duration;
 * one more target per slot level above 1st. One that succeeds has Disadvantage on its next attack
 * against the caster before the caster's next turn (AC5e only: no native or midi flag is limited by
 * target).
 */
export default class CaptivateUndead extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "@item.level",
          choice: false,
          special: "Undead you can see",
          override: true,
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Captivate Undead: Charmed",
        statuses: ["Charmed"],
        options: {
          description: "Charmed, ignoring any immunity to the condition, and Friendly toward the caster. The spell ends if the caster or an ally damages you or forces you to make a saving throw.",
        },
      },
      {
        name: "Captivate Undead: Resisted",
        onSave: true,
        options: {
          durationSeconds: null,
          expiry: "sourceStart",
          description: "On a successful save: Disadvantage on your next attack roll against the caster before the start of the caster's next turn.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once; opponentId === effectOriginTokenId", 20, "flags.automated-conditions-5e.attack.disadvantage"),
        ],
      },
    ];
  }

}
