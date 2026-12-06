import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Boarding Axe (Humblewood Tales): it deals slashing or piercing damage, depending on the end used (DDB
 * gave slashing only). Adding your Proficiency Bonus to climbing checks while you wield it, if you are
 * proficient with axes, is described.
 */
export default class BoardingAxe extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.damage.base.types", ["slashing", "piercing"]);
      },
    };
  }

}
