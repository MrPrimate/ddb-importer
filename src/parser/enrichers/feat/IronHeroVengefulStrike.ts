import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Valda's Spire Iron Hero, the "Iron Hero: Vengeful Strike" DDB action: advantage on attacks
 * against a creature that reduced one of your allies to 0 Hit Points since the end of your last
 * turn. Nothing records who dropped an ally, so the activity marks that creature; with AC5e the
 * mark grants advantage to your attacks only. It uses sourceEnd, which dnd5e skips on the turn the
 * effect is applied: marked on an enemy's turn (the usual case) it ends with your next turn, as the
 * rule reads; marked during your own turn it would run a turn too long, which no native expiry can
 * tell apart at use time, so the description asks for it to be removed by hand.
 */
export default class IronHeroVengefulStrike extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "A creature reduced one of your allies to 0 Hit Points since the end of your last turn",
      targetType: "creature",
      targetCount: 1,
      data: {
        range: rangePatch({ units: "any", override: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Vengeful Strike: Marked",
        activityMatch: "Iron Hero: Vengeful Strike",
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "effectOriginTokenId === tokenId",
            20,
            "flags.automated-conditions-5e.grants.attack.advantage",
          ),
        ],
        options: {
          expiry: "sourceEnd",
          description: "The Iron Hero who marked this creature has Advantage on attack rolls against it until the end of the Iron Hero's next turn. If the creature dropped the ally during the Iron Hero's own turn, remove this mark at the end of that turn.",
        },
      },
    ];
  }

}
