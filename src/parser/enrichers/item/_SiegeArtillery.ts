import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Base for Exploring Eberron's arcane artillery (Siege Staffs and the Long Rod): a fixed engine,
 * not a hand weapon, so DDB's quarterstaff swing is replaced by the release. Activating one takes
 * three Magic actions, priming it (a spell slot or a Breath of Siberys, described), aiming it and
 * releasing it; the release is the item's activity, with its range and long range. Its own Armor
 * Class and Hit Points are in the description.
 */
export default abstract class SiegeArtillery extends DDBEnricherData {

  static ACTIVATION = "The third of three Magic actions: prime the artillery (expending a spell slot, or crushing a Breath of Siberys), aim it, then release";

  /** The release's range for a model with a payload of its own: normal and long, in feet, digits only. */
  get artilleryRange(): { value: string; long: string } {
    return { value: "", long: "" };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  /**
   * The range override every release shares. An activity range has no long range in dnd5e, and the
   * release has no attack roll for it to impose Disadvantage on, so the long range is the reach and
   * the normal range is stated in the activation condition (rangeNote).
   */
  get releaseRange(): Partial<I5eActivity> {
    return {
      range: { value: this.artilleryRange.long, units: "ft", special: "", override: true },
      duration: { value: "", units: "inst", special: "", override: true },
    } as Partial<I5eActivity>;
  }

  /** The text's normal and long range, for the release's activation condition. */
  get rangeNote(): string {
    const { value, long } = this.artilleryRange;
    const format = (feet: string) => Number(feet).toLocaleString("en-US");
    return `Normal range ${format(value)} feet, long range ${format(long)} feet`;
  }

  /**
   * A utility release for the models that carry a spell rather than a payload of their own, its
   * range a multiple of the spell's.
   */
  spellRelease(condition: string, rangeSpecial: string): IDDBActivityData {
    return {
      name: "Release",
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      activationType: "action",
      activationCondition: `${SiegeArtillery.ACTIVATION}. ${condition}`,
      overrideActivation: true,
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: rangeSpecial, override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: { includeBase: false, parts: [] },
      } as Partial<I5eActivity>,
    };
  }

  /** The Long Rod's five Magic actions to set it up or tear it down. */
  static setUp(): IDDBAdditionalActivity {
    return itemFeature("Set Up or Tear Down", {
      activationType: "action",
      activationValue: 5,
      condition: "Five Magic actions set up the rod on its stand, or tear it down for transport",
    });
  }

}
