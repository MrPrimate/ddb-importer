import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { itemActivityId } from "./_ItemActivities";
import _ReloadFirearm from "./_ReloadFirearm";
import { feetRange } from "../data/ActivityShapes";

/**
 * Barron's Blunderbuss (Dr Dhrolin's Dictionary of Dinosaurs), one record per firearm and rarity.
 * Loaded with pebbles, scrap or other small items instead of ammunition, its range becomes 60 feet
 * and the DM can change the damage type to match: Scrap Shot is that shot. The hunting rifle copies
 * (and DDB's Very Rare Musket, which it files as a hunting rifle) load through the base firearm's
 * enricher (`withFirearm`), so they keep its magazine and Reload activities and Scrap Shot spends a
 * shot as the ordinary attack does; the muskets have no magazine. DDB's "Varies" root record is
 * ammunition, with no attack to copy.
 */
export default class BarronsBlunderbuss extends DDBEnricherData {

  /** The scrap-loaded copy of the weapon's attack; `magazine` spends a shot from the item's uses. */
  static scrapShot(magazine: boolean): IDDBAdditionalActivity {
    return {
      duplicate: true,
      overrides: {
        id: itemActivityId("Scrap Shot"),
        name: "Scrap Shot",
        activationCondition: "Loaded with pebbles, scrap or any cluster of small items: the range is 60 feet, and the DM can change the damage type to match the load (a rock bludgeoning, icicles cold)",
        overrideActivation: true,
        addItemConsume: magazine,
        data: { range: feetRange("60") } as Partial<I5eActivity>,
      },
    };
  }

  /** The base firearm's enricher with Scrap Shot added beside its Reload activities. */
  static withFirearm(Firearm: EnricherConstructor): EnricherConstructor {
    // a mixin base must be a plain constructor type; the firearm classes are concrete
    const Base = Firearm as new (...args: ConstructorParameters<EnricherConstructor>) => DDBEnricherData;
    return class BarronsBlunderbussFirearm extends Base {

      override get additionalActivities(): Partial<IDDBAdditionalActivity>[] {
        const magazine = this instanceof _ReloadFirearm && this.supported;
        return [...(super.additionalActivities ?? []), BarronsBlunderbuss.scrapShot(magazine)];
      }

    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if ((this.ddbParser as DDBItem | undefined)?.parsingType !== "weapon") return [];
    return [BarronsBlunderbuss.scrapShot(false)];
  }

}
