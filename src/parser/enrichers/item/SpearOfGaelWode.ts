import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Spear of Gael Wode (Where Evil Lives): +3, piercing resistance and 5 charges regaining 1d4 + 1 at
 * dawn (all DDB's). A charge casts tree stride (a Cast utility stands in when the spell is not in the
 * compendium), it ignores difficult terrain, and a charge on a weapon attack makes vines grasp the target and each enemy within 5
 * feet of it (the parsed DC 20 Strength save, Restrained); the parsed DC 20 Strength check frees a
 * creature.
 */
export default class SpearOfGaelWode extends DDBEnricherData {

  static CASTS = [{ spell: "Tree Stride", charges: 1 }];

  // the parse's vines save and escape check are dropped for an enricher with activities of its own
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks(SpearOfGaelWode.CASTS),
      ...SpearOfGaelWode.CASTS.filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges })),
    ];
  }

  override async cleanup(): Promise<void> {
    // the parse's charged save, the vines, is not its primary activity
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const vines = Object.values(activities).find((activity) => activity.type === "save" && activity.name === "Save");
    if (vines) {
      vines.name = "Grasping Vines";
      vines.activation = {
        type: "special",
        value: null,
        condition: "When you make a weapon attack with the spear: the attack's target and each enemy within 5 feet of them",
        override: true,
      };
      vines.duration = { value: "", units: "spec", special: "Until freed", override: true };
      // centred on the attack's target, so placed rather than following the wielder
      if (vines.target?.template) vines.target.template.type = "sphere";
      // the vines spend the spear's charges, which only its attuned wielder can use
      vines.visibility = { ...(vines.visibility ?? {}), requireMagic: true } as I5eActivity["visibility"];
    }
    setItemCastCharges(this.data, SpearOfGaelWode.CASTS);
    dropCastFallbacks(this, SpearOfGaelWode.CASTS.map((cast) => cast.spell));
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Spear of Gael Wode: Ignore Difficult Terrain",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "While holding the spear you ignore difficult terrain." },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("all", 20, "system.attributes.movement.ignoredDifficultTerrain"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "5", [{ period: "dawn", type: "formula", formula: "1d4 + 1" }]);
  }

}
