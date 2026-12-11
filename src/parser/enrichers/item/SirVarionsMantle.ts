import SRDSummonItem from "./SRDSummonItem";
import { optinSkillAdvantage, removeItemCasts, removeItemSpellListEntries } from "./_ItemActivities";
import { activityActivation, specialDuration } from "../data/ActivityShapes";

/**
 * Sir Varion's Mantle (The Griffon's Saddlebag: Book Two): 10 minutes cast find steed from it, the
 * steed always a giant toad, which the spell's own mounts do not include. It is a summon of the SRD
 * Giant Toad from the item summon table (as find steed's celestial, fey or fiend) in place of DDB's
 * cast and utility; it stays until it drops to 0 hit points or your attunement ends, and then can't
 * be called again for 2 days (by hand). While mounted you have Advantage on Persuasion checks (an
 * opt-in).
 */
export default class SirVarionsMantle extends SRDSummonItem {

  static STEED = "Find Steed";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return (super.additionalActivities ?? []).map((summon) => ({
      ...summon,
      build: {
        ...summon.build,
        activationOverride: activityActivation({
          type: "minute",
          value: 10,
          condition: "Cast find steed from the mantle: the steed is a giant toad, a celestial, fey or fiend (your choice), with the spell's telepathic bond, Intelligence of at least 6 and a language of your choice (by hand). When it drops to 0 hit points, wait 2 days before calling it again",
        }),
      },
      overrides: {
        ...summon.overrides,
        noConsumeTargets: true,
        data: {
          ...summon.overrides?.data,
          creatureTypes: ["celestial", "fey", "fiend"],
          duration: specialDuration("Until it drops to 0 hit points or your attunement to the mantle ends"),
        },
      },
    }));
  }

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Sir Varion's Mantle: Mounted",
      "per",
      "While you are mounted",
      "While you're mounted, you have Advantage on Charisma (Persuasion) checks.",
    );
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    removeItemCasts(this.data, [SirVarionsMantle.STEED]);
    removeItemSpellListEntries(this, [SirVarionsMantle.STEED]);
  }

}
