import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemProperty, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Staff of the Rooted Hills (Bigby Presents: Glory of the Giants): a +1 quarterstaff (DDB's). The
 * first time you hit a creature with it on your turn, a DC 12 Strength save or Restrained by
 * spectral vines until the start of your next turn (built here: the parsed save goes when other
 * activities are added). Invoking the rune casts hold person (DC 12) or speak with plants, one of
 * them per dawn: the item's one use, kept spent across a re-import.
 */
export default class StaffOfTheRootedHills extends DDBEnricherData {

  static SPELLS = ["Hold Person", "Speak with Plants"];

  static VINES = "Spectral Vines";

  /** The parse gave the staff's attack the restraint's duration. */
  override get activity(): IDDBActivityData {
    return { primaryOnly: true, data: { duration: { value: "", units: "inst", special: "", override: true } } };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemProperty(StaffOfTheRootedHills.VINES, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], formula: "12" },
        condition: "The first time you hit a creature with the staff on your turn",
        data: { duration: { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"] },
      }),
      ...StaffOfTheRootedHills.SPELLS
        .filter((spell) => !shipped.includes(spell))
        .map((spell) => itemCast(spell, { charges: 1, ...(spell === "Hold Person" ? { dc: 12 } : {}) })),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Rooted Hills: Restrained",
      activityMatch: StaffOfTheRootedHills.VINES,
      statuses: ["Restrained"],
      options: { transfer: false, durationSeconds: null, expiry: "sourceStart", description: "Restrained by spectral vines until the start of the staff wielder's next turn." },
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, StaffOfTheRootedHills.SPELLS.map((spell) => ({ spell, charges: 1, ...(spell === "Hold Person" ? { dc: 12 } : {}) })));
  }

}
