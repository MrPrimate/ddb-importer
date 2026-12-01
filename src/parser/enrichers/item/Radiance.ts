import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Radiance (Candlekeep Mysteries), a wand shaped as a hand mirror: +1 to spell attack rolls (DDB's
 * modifier; ignoring half cover has no dnd5e field), dim light in a 5 foot radius while surrounded
 * by darkness (a disabled effect to enable), and once per dawn an attuned holder casts enhance
 * ability on themselves only, as a bonus action. The parser read the light's 5 feet as the area of
 * an action.
 */
export default class Radiance extends DDBEnricherData {

  static SPELL = "Enhance Ability";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(Radiance.SPELL)
      ? []
      : [itemCast(Radiance.SPELL, { charges: 1 })];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Radiance: Light",
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "The mirror sheds dim light in a 5-foot radius while surrounded by darkness. Enable this effect in darkness.",
        },
        tokenChanges: [
          helper.upgradeChange(5, 20, "token.light.dim"),
        ],
      },
    ];
  }

  /** A shipped spell clears the item's uses; the cast spends this daily use. */
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  /** The cast, built or shipped, spends the daily use and targets only you, as a bonus action. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: Radiance.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, {
      [Radiance.SPELL]: {
        activation: { type: "bonus", value: 1, condition: "While attuned and holding the mirror; you are the only target" },
        range: { value: "", units: "self" },
        target: {
          affects: { count: "", type: "self", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    });
  }

}
