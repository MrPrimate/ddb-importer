import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Orrery of the Wanderer (Acquisitions Incorporated), an artifact: +1 AC while it is within 30 feet
 * (DDB's modifier). Master of Travel, with all six components installed: 7 charges (1d4 + 4 back at
 * dawn, parsed from the text) cast contact other plane (3), demiplane (6), gate (7), plane shift (5)
 * or teleportation circle (3) with save DC 17, as an action while touching it. The casts replace
 * the parsed utility. Random properties and the alignment shift are the DM's.
 */
export default class OrreryOfTheWanderer extends DDBEnricherData {

  static CASTS = [
    { spell: "Contact Other Plane", charges: 3, dc: 17 },
    { spell: "Demiplane", charges: 6, dc: 17 },
    { spell: "Gate", charges: 7, dc: 17 },
    { spell: "Plane Shift", charges: 5, dc: 17 },
    { spell: "Teleportation Circle", charges: 3, dc: 17 },
  ];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return OrreryOfTheWanderer.CASTS
      .filter((cast) => !shipped.includes(cast.spell))
      .map(({ spell, charges, dc }) => itemCast(spell, { charges, dc }));
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, OrreryOfTheWanderer.CASTS);
    // "you can use an action and expend 1 or more charges": the 1-minute spells too
    const action = { activation: { type: "action" as const, value: 1, condition: "" } };
    setItemCastDetails(data, Object.fromEntries(OrreryOfTheWanderer.CASTS.map(({ spell }) => [spell, action])));
  }

}
