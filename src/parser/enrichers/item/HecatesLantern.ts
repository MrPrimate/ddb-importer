import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks, dropCastFallbacks, itemCast, itemFeature, itemProperty, itemUses, setItemCastCharges, setItemCastDetails,
  shippedItemSpellNames,
} from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Hecate's Lantern (Book of Ebon Tides), brandished to use: 12 charges regaining 1d12 + 1 at dawn.
 * Create Mire (5 charges) makes shadow mire in a 40-foot radius centred on you; Force Shift (3) forces
 * a shapeshifter within 120 feet to change form (DC 13 Charisma save if unwilling, the parsed save);
 * it casts moonbeam (2, at any point you can see) and child of light and darkness (8). Spending the
 * last charge risks the lantern vanishing on a d20.
 */
export default class HecatesLantern extends DDBEnricherData {

  static CASTS = [
    { spell: "Moonbeam", charges: 2 },
    { spell: "Child of Light and Darkness", charges: 8 },
  ];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const mire = itemFeature("Create Mire", {
      activationType: "action",
      condition: "Create shadow mire in a 40-foot radius centered on you; it stays where it was made",
      charges: "5",
    });
    // a placed area, so a sphere at the user's position rather than a following emanation
    foundry.utils.setProperty(mire, "build.targetOverride", {
      override: true,
      affects: { type: "", count: "", choice: false },
      template: { type: "sphere", size: "40", units: "ft", count: "1", contiguous: false },
    });
    foundry.utils.setProperty(mire, "overrides.noTemplate", false);
    return [
      mire,
      itemProperty("Force Shift", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], formula: "13" },
        activationType: "action",
        condition: "A shapeshifter you can see shifts its form; an unwilling one makes the save to negate it",
        range: { value: "120", units: "ft" },
        charges: "3",
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      ...castFallbacks(HecatesLantern.CASTS),
      ...HecatesLantern.CASTS.filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges })),
      lastChargeCheck(),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, HecatesLantern.CASTS);
    setItemCastDetails(this.data, { Moonbeam: { range: { value: "", units: "spec", special: "Any point you can see" } } });
    dropCastFallbacks(this, HecatesLantern.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "12", [{ period: "dawn", type: "formula", formula: "1d12 + 1" }]);
  }

}
