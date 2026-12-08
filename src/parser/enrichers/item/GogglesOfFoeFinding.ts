import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Goggles of Foe-Finding (D&D Beyond Drops): your ranged weapon attacks ignore
 * Half and Three-Quarters Cover. dnd5e adds a target's cover status to its AC
 * (`attributes.ac.cover`) and has no key for an attacker to ignore it, so with AC5e a grants
 * modifyAC takes the cover back off the target's AC on a ranged weapon attack, down to the target's
 * minimum AC. An AC override already leaves cover out, so it is skipped. AC5e applies the bonus to every
 * target of a roll but reads the first one's cover, so it needs a single target. Cover that AC5e's
 * optional cover integrations add without the status is not seen. DDB's description utility is kept.
 */
export default class GogglesOfFoeFinding extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Goggles of Foe-Finding",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            // AC without cover, which never drops below the target's minimum AC
            "bonus=(max(opponentActor.attributes.ac.min, opponentActor.attributes.ac.value - opponentActor.attributes.ac.cover) - opponentActor.attributes.ac.value); singleTarget && actionType.rwak && opponentActor.attributes.ac.cover > 0 && opponentActor.attributes.ac.override == null; name=Goggles of Foe-Finding; description=Ranged weapon attacks ignore Half and Three-Quarters Cover set by the cover statuses",
            20,
            "flags.automated-conditions-5e.grants.modifyAC",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Your ranged attacks with weapons ignore Half Cover and Three-Quarters Cover.",
        },
      },
    ];
  }

}
