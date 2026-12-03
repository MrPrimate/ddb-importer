import type DDBItem from "../../item/DDBItem";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Staff, the arcane focus DDB sends as gear: a quarterstaff weapon copied from the SRD. A record DDB
 * sends as a weapon with its own damage (The Lord of the Rings Roleplaying's 1d4 / 1d6 Staff) keeps
 * the weapon parse.
 */
export default class Staff extends DDBEnricherData {

  get isDDBWeapon(): boolean {
    return (this.ddbParser as DDBItem | undefined)?.ddbDefinition?.filterType === "Weapon";
  }

  override get addAutoAdditionalActivities(): boolean {
    return this.isDDBWeapon;
  }

  override get stopDefaultActivity(): boolean {
    return !this.isDDBWeapon;
  }

  override get documentStub(): IDDBDocumentStub | null {
    if (this.isDDBWeapon) return null;
    return {
      documentType: "weapon",
      parsingType: "staff",
      replaceDefaultActivity: false,
      systemType: {
        value: "simpleM",
        baseItem: "quarterstaff",
      },
      copySRD: {
        name: "Quarterstaff",
        type: "weapon",
        uuid: this.is2014
          ? "Compendium.dnd5e.items.Item.g2dWN7PQiMRYWzyk"
          : "Compendium.dnd5e.equipment24.Item.phbwepQuartersta",
      },
    };
  }

}
