import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Sensory Stone (Planescape: Adventures in the Multiverse): as an action, you or a willing creature
 * you designate touches it and experiences the stored sensation. As a reaction, record a sensation
 * of up to 6 seconds felt by a creature within 30 feet, replacing the stored one. As a bonus action,
 * end the Charmed or Frightened condition on yourself, destroying the stone (its one use).
 */
export default class SensoryStone extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Experience Sensation",
      activationType: "action",
      activationCondition: "You or a willing creature you designate touches the stone; the illusory experience is fleeting and harmless",
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Record Sensation", {
        activationType: "reaction",
        condition: "A sensation of no more than 6 seconds experienced by a creature of your choice; it replaces the stored one",
        range: { value: "30", units: "ft" },
        targetCreature: true,
      }),
      itemFeature("Siphon Sensation", {
        activationType: "bonus",
        condition: "End the Charmed or Frightened condition on yourself; the stone is destroyed (delete it)",
        charges: "1",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
