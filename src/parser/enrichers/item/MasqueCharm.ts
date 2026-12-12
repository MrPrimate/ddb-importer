import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemCast, itemCastSpellName, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";
import { actionActivation, activationPatch, activityDuration, castSpellPatch } from "../data/ActivityShapes";

/**
 * Masque Charm (Strixhaven: A Curriculum of Chaos): disguise self as an action (DC 13 to discern the
 * disguise, the cast's DC), once per sunset. A second cast for the 6-hour option sets the spell's
 * duration (the Disguised effect keeps the spell's hour, extended by hand); the charm turning
 * nonmagical is by hand.
 */
export default class MasqueCharm extends DDBEnricherData {

  static SPELL = "Disguise Self";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(MasqueCharm.SPELL)
      ? []
      : [itemCast(MasqueCharm.SPELL, { charges: 1 })];
  }

  /** DDB's one use, back at sunset; a shipped spell clears the item's uses. */
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dusk", type: "recoverAll", formula: "" }]);
  }

  /** The cast, built or shipped, spends the sunset use as an action. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: MasqueCharm.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, {
      [MasqueCharm.SPELL]: {
        // the DC of the check to discern the disguise
        dc: 13,
        activation: actionActivation("DC 13 to discern the disguise; removing the charm ends it"),
      },
    });
    // the 6-hour casting, sharing the sunset use, from whichever cast (built or shipped) exists
    const activities = (this.data.system?.activities ?? {}) as Record<string, I5eActivity>;
    const cast = Object.values(activities).find((activity) => activity.type === "cast" && itemCastSpellName(activity) === MasqueCharm.SPELL);
    if (!cast) return;
    const id = utils.namedIDStub("Disguise Self 6 Hours", { prefix: "cast" });
    activities[id] = foundry.utils.mergeObject(foundry.utils.deepClone(cast), {
      _id: id,
      name: `${MasqueCharm.SPELL} (6 Hours)`,
      sort: (cast.sort ?? 0) + 1,
      duration: activityDuration({ units: "hour", value: "6" }),
      activation: activationPatch({
        condition: "DC 13 to discern the disguise; the charm becomes nonmagical when it ends; removing the charm ends it",
      }),
      // cast from the charm's labelled activity, not a second identical spellbook entry
      spell: castSpellPatch({ spellbook: false }),
    }) as I5eActivity;
  }

}
