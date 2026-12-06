import DDBEnricherData from "../data/DDBEnricherData";
import { hasItemSource } from "./_ItemActivities";

/**
 * Cannonball (Steinhardt's Guide to the Eldritch Hunt): ammunition for Artillery weapons, so a
 * cannonball rather than the firearm bullet DDB's Ammunition subtype gives, matching the Steinhardt's
 * Cannon. Source-gated, as the name is generic.
 */
export default class Cannonball extends DDBEnricherData {

  override get override(): IDDBOverrideData | null {
    return hasItemSource(this, 249) ? { data: { "system.type.subtype": "cannonballs" } } : null;
  }

}
