import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallbacks, ownUseCastFallbacks, setItemCastDetails } from "./_ItemActivities";

const KICK = "Kick an object that has a mundane or magical means of preventing access";

/**
 * Knocking Boots (The Griffon's Saddlebag: Book One): once per dawn a kick casts knock on the object
 * kicked (DDB's cast and its dawn use, made a touch range), with a dawn-use fallback.
 */
export default class KnockingBoots extends DDBEnricherData {

  static CASTS = [{ spell: "Knock", activation: { type: "action" as TActivationCost, value: 1, condition: KICK } }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks(KnockingBoots.CASTS);
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Knock: { activation: { type: "action", value: 1, condition: KICK }, range: { value: "", units: "touch" } },
    });
    dropCastFallbacks(this, ["Knock"]);
  }

}
