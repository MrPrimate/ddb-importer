import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { removeItemCasts, removeItemSpellListEntries } from "./_ItemActivities";

/**
 * Omenbringer's Mantle (The Griffon's Saddlebag: Book One): Resistance to Necrotic damage (an effect;
 * DDB's modifier carries a restriction, so the parse builds none) and a falling rate of 60 feet per round
 * with no fall damage (text). Its find familiar, cast as a Magic action, is always a Raven (Raven
 * Familiar: the SRD summon table's raven, in place of DDB's cast, which offered any form); after
 * dropping to 0 Hit Points it returns only after the next dusk.
 */
export default class OmenbringersMantle extends SRDSummonItem {

  override get effects(): IDDBEffectHint[] {
    return [
      ...super.effects,
      {
        name: "Omenbringer's Mantle",
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("necrotic")],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Resistance to Necrotic damage. You fall only 60 feet per round and take no damage from the fall.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    removeItemCasts(this.data as { system?: { activities?: Record<string, I5eActivity> } }, ["Find Familiar"]);
    removeItemSpellListEntries(this, ["Find Familiar"]);
  }

}
