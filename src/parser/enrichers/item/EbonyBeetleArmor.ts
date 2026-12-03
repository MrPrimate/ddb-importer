import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Ebony Beetle Armor (Book of Ebon Tides), every armor record: immunity to slashing damage (DDB's) and
 * no Strength requirement or Stealth Disadvantage. DDB sends a requirement of 1 for the heavy
 * versions, which the sheet shows as a Strength minimum, so it is cleared.
 */
export default class EbonyBeetleArmor extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.strength", 0);
      },
    };
  }

}
