import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Boon of the Archlich, the "Vessel of Vitality" DDB action: an uncharged Soul Vessel
 * gains a soul when you finish a Long Rest. The vessel is a transformation item DDB does not model.
 */
export default class VesselOfVitality extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "longRest",
      activationCondition: "If your Soul Vessel is not charged, it gains a soul and becomes charged",
    };
  }

}
