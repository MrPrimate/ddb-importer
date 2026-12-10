import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Roake's Clay Urn (Obojima: Tales from the Tall Grass): as an action, one spirit of your choice within
 * 30 feet that can see or hear you makes a DC 13 Wisdom save or is sealed inside in slumber until the
 * seal breaks or the urn is destroyed; a spirit of challenge rating 3 or higher succeeds. Once it has
 * sealed a spirit the urn can't be used again. The save targets one creature at 30 feet (the parse
 * placed a 30-foot area around you) and spends nothing, as a spirit that saves leaves the urn
 * usable; Spirit Sealed spends its single use, never restored, after which the save's cost (99 per
 * spent use) is more than is left and dnd5e refuses it.
 */
export default class RoakesClayUrn extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Seal a Spirit",
      activationCondition: "One spirit that can see or hear you; a spirit of challenge rating 3 or higher succeeds automatically. On a failed save use Spirit Sealed",
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      addItemConsume: true,
      // nothing while the urn is unused (dnd5e skips a zero cost); refused once a spirit is sealed
      itemConsumeValue: "99 * @item.uses.spent",
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: specialDuration("Until the urn's seal is broken or the urn is destroyed"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Spirit Sealed", {
        charges: "1",
        condition: "A spirit failed its save and is sealed inside; the urn can't be used again",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
