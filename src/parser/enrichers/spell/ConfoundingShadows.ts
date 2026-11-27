import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A failed save leaves the target unable to see the caster until the end of the caster's next turn.
 * A status would hide the caster from everyone, so the effect scopes it to the caster with AC5e: the
 * caster's attacks on the target have Advantage and the target's attacks on the caster Disadvantage.
 */
export default class ConfoundingShadows extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Confounding Shadows: Can't See the Caster",
        activityMatch: "Cast",
        options: {
          expiry: "sourceEnd",
          description: "You can't see the caster until the end of the caster's next turn.",
        },
        ac5eChanges: [
          // a grants flag is read on rolls against the holder: the roller (the caster) is `tokenId`
          DDBEnricherData.ChangeHelper.ac5eChange("effectOriginTokenId === tokenId", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
          DDBEnricherData.ChangeHelper.ac5eChange("opponentId === effectOriginTokenId", 20, "flags.automated-conditions-5e.attack.disadvantage"),
        ],
      },
    ];
  }

}
