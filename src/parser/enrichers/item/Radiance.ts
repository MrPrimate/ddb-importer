import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { activityRange, bonusActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Radiance (Candlekeep Mysteries), a wand shaped as a hand mirror: +1 to spell attack rolls (DDB's
 * modifier), ignoring half cover on spell attacks (dnd5e adds a target's cover status to its AC and
 * has no key to ignore it, so with AC5e a grants modifyAC takes the 2 back off a single target in half
 * cover, down to its minimum AC; three-quarters cover still counts, an AC override already leaves cover
 * out, and AC5e's optional cover integrations are not seen), dim light in a 5 foot radius while
 * surrounded by darkness (a disabled effect to enable), and once per dawn an attuned holder casts
 * enhance ability on themselves only, as a bonus action (DDB's item spell or the one read from the
 * description). The parser read the light's 5 feet as the area of an action.
 */
export default class Radiance extends DDBEnricherData {

  static SPELL = "Enhance Ability";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Radiance: Half Cover",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(
            // AC without half cover, which never drops below the target's minimum AC
            "bonus=(max(opponentActor.attributes.ac.min, opponentActor.attributes.ac.value - 2) - opponentActor.attributes.ac.value); singleTarget && (actionType.msak || actionType.rsak) && opponentActor.attributes.ac.cover === 2 && opponentActor.attributes.ac.override == null; name=Radiance; description=Spell attacks ignore half cover set by the Half Cover status",
            20,
            "flags.automated-conditions-5e.grants.modifyAC",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "You ignore half cover when making a spell attack while holding the wand.",
        },
      },
      {
        name: "Radiance: Light",
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "The mirror sheds dim light in a 5-foot radius while surrounded by darkness. Enable this effect in darkness.",
        },
        tokenChanges: [
          helper.upgradeChange(5, 20, "token.light.dim"),
        ],
      },
    ];
  }

  /** A shipped spell clears the item's uses; the cast spends this daily use. */
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  /** The cast spends the daily use and targets only you, as a bonus action. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: Radiance.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, {
      [Radiance.SPELL]: {
        activation: bonusActivation("While attuned and holding the mirror; you are the only target"),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }),
      },
    });
  }

}
