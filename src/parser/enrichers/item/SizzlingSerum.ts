import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub } from "./_ItemActivities";
import { damagePatch, feetRange } from "../data/ActivityShapes";

/**
 * Sizzling Serum (Grim Hollow Campaign Guide): one throw, a Magic action at a Construct or object you
 * can see within 30 feet, which makes a DC 15 Constitution save against 10d6 Fire damage, half on a
 * success.
 */
export default class SizzlingSerum extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Hurl Serum",
      activationType: "action",
      activationCondition: "Target a Construct or an object you can see",
      overrideActivation: true,
      addItemConsume: true,
      targetType: "creatureOrObject",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: feetRange("30"),
        damage: damagePatch({ onSave: "half" }),
      } as Partial<I5eActivity>,
    };
  }

  override get documentStub(): IDDBDocumentStub {
    return consumableStub();
  }

  // one of the stack per throw, kept at quantity 0 so the last throw's card stays usable; an
  // instant throw needs no effect tracking it
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
