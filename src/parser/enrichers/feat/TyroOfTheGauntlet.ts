import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Heroes of Faerun Tyro of the Gauntlet. Stand as One is DDB's reaction. Vigilant: taking the
 * Ready action gives the next attack roll against you Disadvantage before the start of your next
 * turn, a self effect with midi-qol or AC5e (AC5e's once, or DAE's isAttacked, ends it after that
 * attack). Extends Generic so DDB's action still builds on the feat.
 */
export default class TyroOfTheGauntlet extends Generic {

  static VIGILANT = "Vigilant";

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: TyroOfTheGauntlet.VIGILANT,
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          activationOverride: { type: "special", value: null, condition: "When you take the Ready action" },
        },
        overrides: {
          targetType: "self",
          noConsumeTargets: true,
          data: {
            range: rangePatch({ units: "self", value: null, override: true }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: TyroOfTheGauntlet.VIGILANT,
        activityMatch: TyroOfTheGauntlet.VIGILANT,
        // DAE ends it after the next attack against you, as AC5e's once does; the expiry is the ceiling
        daeSpecialDurations: ["isAttacked"],
        options: {
          expiry: "sourceStart",
          description: "The next attack roll made against you has Disadvantage before the start of your next turn.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
      },
    ];
  }

}
