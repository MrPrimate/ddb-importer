import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";

/**
 * Soul Lamp (Where Evil Lives): 6 charges (DDB's), with no dawn recovery. A charge summons the
 * specter within (one at a time, for 1 hour); the parse gave it a 5-foot area. A charge comes back
 * when a creature that isn't a Construct or Undead dies within 20 feet.
 */
export default class SoulLamp extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Summon the Specter",
      activationType: "action",
      activationCondition: "Speak the command word: a specter appears in an unoccupied space within 5 feet, obeys your verbal commands and acts immediately after you; only one at a time, destroyed after 1 hour or at 0 hit points",
      overrideActivation: true,
      targetSelf: true,
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Draw in a Soul", {
        condition: "A creature that isn't a Construct or Undead dies within 20 feet of the lantern: it regains 1 charge",
        charges: "-min(1, @item.uses.spent)",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6");
  }

}
