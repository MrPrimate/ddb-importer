import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";

/**
 * D&D Beyond Drops Shadow Pact (Planar Pact feat). Darkvision is DDB's modifiers (60 feet, or 30
 * more). Shroud of Shadows (DDB's action, the feat's Short Rest use, made self-targeted by its own
 * enricher) gives the token 5 feet of Dim Light for the activity's minute. Shadow Blood rerolls 1s on the dice of healing you roll for
 * yourself while not in Bright Light; with AC5e that is an opt-in, since a heal you roll for someone
 * else is not covered. Hit Dice rolls are outside AC5e, so those stay manual. Extends Generic so
 * DDB's action-matched activities still build on the feat.
 */
export default class ShadowPact extends Generic {

  static SHROUD = "Shroud of Shadows";

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: ShadowPact.SHROUD,
        activityMatch: ShadowPact.SHROUD,
        options: {
          expiry: null,
          description: "You radiate a 5-foot Emanation of Dim Light. It ends early if you dismiss it (no action required) or you have the Incapacitated condition.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("5", 20, "token.light.dim"),
        ],
      },
      {
        name: "Shadow Blood",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "modifier=r1; optin; name=Shadow Blood; description=Healing yourself while entirely within Dim Light or Darkness; isHeal && healing && !rollingActor.lightLevel.bright",
            20,
            "flags.automated-conditions-5e.damage.modifier",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "When you roll a die to determine the Hit Points you regain, you can reroll a 1 while you're entirely within Dim Light or Darkness, and you must use the new roll.",
        },
      },
    ];
  }

}
