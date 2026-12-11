import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";
import { feetRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Cracked Driftglobe (Candlekeep Mysteries): the globe emanates the light spell at will when you
 * speak its command word within 60 feet of it, a free cast on the globe as the Driftglobe's light.
 * The parser read the 60 feet as an area around you. A carried globe's light is a disabled effect to
 * enable, as the cast lights an object rather than a token.
 */
export default class CrackedDriftglobe extends DDBEnricherData {

  static SPELL = "Light";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(CrackedDriftglobe.SPELL)
      ? []
      : [itemCast(CrackedDriftglobe.SPELL)];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Cracked Driftglobe: Light",
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "The globe sheds the light spell's bright light in a 20-foot radius and dim light for a further 20 feet. Equip the lit globe and enable this effect while you carry it.",
        },
        tokenChanges: [
          helper.upgradeChange(20, 20, "token.light.bright"),
          helper.upgradeChange(40, 20, "token.light.dim"),
        ],
      },
    ];
  }

  /** The cast, built or shipped, is free and lights the globe from up to 60 feet away. */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: [CrackedDriftglobe.SPELL] });
    setItemCastDetails(this.data, {
      [CrackedDriftglobe.SPELL]: {
        range: feetRange("60"),
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "The driftglobe",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }),
      },
    });
  }

}
