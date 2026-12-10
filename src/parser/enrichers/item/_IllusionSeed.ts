import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * The Book of Ebon Tides illusion seeds: thrown 5 feet or more away (an action) to become the seed's
 * illusion, which lasts 2d12 hours outside the Shadow Realm and is permanent in it, until dispel magic
 * (DC 13) unravels it. The throw spends the seed, which is used up. Each seed adds what its illusion
 * becomes, and a roll or check where the text has one. DDB parses most seeds as wondrous consumables
 * and a few as trinkets with no use, which the shared use here covers.
 *
 * Everything a seed does happens on the throw itself: throwing the last seed deletes the item, and only
 * the throw's chat card (which keeps the deleted item's data) is left to roll from afterwards.
 */
export default abstract class IllusionSeed extends DDBEnricherData {

  static THROW = "Throw the Seed";

  /** What the thrown seed becomes ("a small cask of ale and four tankards"). */
  abstract get creates(): string;

  /** A roll made on the throw (the dragon seed's table). */
  get throwRoll(): { formula: string; name: string } | undefined {
    return undefined;
  }

  /** Skills for a check made on the throw and read against the seed's table, with no DC. */
  get throwCheck(): string[] | undefined {
    return undefined;
  }

  /** How long the illusion lasts outside the Shadow Realm, when the seed says otherwise. */
  get lasts(): string {
    return "2d12 hours outside the Shadow Realm; permanent in it";
  }

  override get type(): IDDBActivityType {
    return this.throwCheck ? DDBEnricherData.ACTIVITY_TYPES.CHECK : DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  /** Extra activity data for the throw (a seed's damage). */
  get throwData(): Partial<I5eActivity> {
    return {};
  }

  override get activity(): IDDBActivityData {
    const check = this.throwCheck;
    return {
      name: IllusionSeed.THROW,
      activationType: "action",
      activationCondition: `Throw the seed at least 5 feet from you: ${this.creates}. Dispel magic (DC 13) unravels it`,
      overrideActivation: true,
      // a character import has no parsed use, and some seeds parse as trinkets with none
      addItemConsume: true,
      targetType: "space",
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: "At least 5 feet from you", override: true },
        duration: specialDuration(this.lasts),
        ...(this.throwRoll ? { roll: { prompt: false, visible: true, ...this.throwRoll } } : {}),
        ...(check ? { check: { ability: "", associated: check, dc: { calculation: "", formula: "" } } } : {}),
        ...this.throwData,
      },
    };
  }

  // the seed is used up: spending its one use takes it from the stack
  override get override(): IDDBOverrideData {
    return { uses: { spent: 0, max: "1", recovery: [], autoDestroy: true } };
  }

}
