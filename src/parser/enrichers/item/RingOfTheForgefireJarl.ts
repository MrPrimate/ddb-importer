import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import JarlpactRing from "./_JarlpactRing";

/**
 * Ring of the Forgefire Jarl (Northlands Worldbook): your melee weapon attacks deal an extra 1d6 Fire
 * on a hit, a damage rule in place of the parse's charge-spending damage activity. Furnace Blast and
 * Echo of the Forge are DDB's Burning Hands and Heat Metal casts (1 charge each), cast at level 4.
 */
export default class RingOfTheForgefireJarl extends JarlpactRing {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get ringEffects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Ring of the Forgefire Jarl",
      changes: [helper.ruleBonusChange("damage", "1d6[fire]", { conditions: helper.MELEE_WEAPON_ATTACK_FILTER })],
      options: { transfer: true, durationSeconds: null, expiry: null, description: "Your melee weapon attacks deal an extra 1d6 Fire damage on a hit." },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Burning Hands": { level: 4 },
      "Heat Metal": { level: 4 },
    });
  }

}
