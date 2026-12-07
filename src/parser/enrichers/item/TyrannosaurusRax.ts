import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemFeature } from "./_ItemActivities";

/**
 * Tyrannosaurus Rax (The Griffon's Saddlebag: Book Two), a +1 greataxe (DDB's). Twice per dawn a
 * bonus action starts a rampage of up to 1 minute (Rampage, an effect on you), ending early if you
 * don't move through a hostile creature's space on your turn or drop to 0 hit points. While
 * rampaging you can move through the space of a creature your size or smaller without provoking its
 * opportunity attacks, once per turn forcing one such creature to make a DC 15 Strength or Dexterity
 * save (its choice) or take 1d6 bludgeoning and be knocked prone (Trample, DDB's save), and the axe
 * scores a critical hit on a 19 or 20 against objects, structures and prone creatures (an AC5e
 * critical threshold against prone creatures; objects by hand).
 */
export default class TyrannosaurusRax extends DDBEnricherData {

  static RAMPAGE = "Rampage";

  static TRAMPLE = "Trample";

  /** DDB's parsed saves and checks stay beside the activities this adds. */
  override get keepParsedActivities(): boolean {
    return true;
  }

  /** The dnd5e identifier the parser gives this record, which the AC5e condition matches. */
  get axeIdentifier(): string {
    return utils.referenceNameString(`${this.ddbParser.originalName}`.toLowerCase());
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const rampage = itemFeature(TyrannosaurusRax.RAMPAGE, {
      activationType: "bonus",
      condition: "While holding the axe. Ends early if you don't move through a hostile creature's space on your turn, or if you drop to 0 hit points",
      period: "dawn",
      periodUses: "2",
      duration: { value: "1", units: "minute" },
      effects: true,
    });
    // midi would otherwise start a rampage after every hit with the axe
    foundry.utils.setProperty(rampage, "overrides.data.midiProperties.otherActivityCompatible", false);
    return [rampage];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Tyrannosaurus Rax: Trampled",
      // effects link before override.func renames DDB's parsed save to Trample
      activityMatch: "Save",
      statuses: ["Prone"],
      options: { transfer: false, durationSeconds: null, expiry: null, description: "Knocked prone by the rampage." },
    }, {
      name: "Tyrannosaurus Rax: Rampaging",
      activityMatch: TyrannosaurusRax.RAMPAGE,
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(
          `set=min(baseValue, 19); opponentActor.statuses.prone && item.identifier === '${this.axeIdentifier}'`,
          20,
          "flags.automated-conditions-5e.attack.criticalThreshold",
        ),
      ],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "You can move through the space of any creature of your size or smaller, and moving through it doesn't provoke its opportunity attacks for the rest of the turn. Once on each of your turns you can force one such creature to save against Trample. Attacks with the axe score a critical hit against objects, structures and prone creatures on a roll of 19 or 20. Ends early if you don't move through a hostile creature's space on your turn, or if you drop to 0 hit points.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      // the rampage's own two uses keep their spent count across a re-import
      retainActivityUseSpent: [TyrannosaurusRax.RAMPAGE],
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = TyrannosaurusRax.TRAMPLE;
          foundry.utils.setProperty(activity, "activation", { type: "special", value: null, condition: "Once on each of your turns while rampaging: a creature whose space you move through saves with Strength or Dexterity, its choice", override: true });
          foundry.utils.setProperty(activity, "range", { value: null, units: "spec", special: "A creature whose space you move through", override: true });
          foundry.utils.setProperty(activity, "target.override", true);
          foundry.utils.setProperty(activity, "target.affects", { type: "creature", count: "1", choice: false, special: "" });
          // the prone condition is open-ended, so the save takes no duration
          foundry.utils.setProperty(activity, "duration", { value: "", units: "inst", special: "", override: true });
          foundry.utils.setProperty(activity, "damage.critical.allow", false);
          foundry.utils.setProperty(activity, "visibility", { ...activity.visibility, requireMagic: true });
          // midi would otherwise run the trample after every hit with the axe
          foundry.utils.setProperty(activity, "midiProperties", { ...activity.midiProperties, otherActivityCompatible: false });
        }
      },
    };
  }

}
