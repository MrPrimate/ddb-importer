import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Golden Harper Pin (Forgotten Realms: Adventures in Faerûn): while wearing it you can cast nondetection
 * on yourself, lasting until you end it, remove the pin or end your attunement. A free self cast,
 * built when DDB ships none, in place of the parsed utility; a "Cast Nondetection" utility stands in
 * when the spell is missing from the compendium.
 */
export default class GoldenHarperPin extends DDBEnricherData {

  static SPELL = "Nondetection";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks([{ spell: GoldenHarperPin.SPELL, condition: "on yourself, until you end it (no action), remove the pin, or end your attunement" }]),
      ...(shippedItemSpellNames(this).includes(GoldenHarperPin.SPELL) ? [] : [itemCast(GoldenHarperPin.SPELL)]),
    ];
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, [GoldenHarperPin.SPELL]);
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { unlimited: [GoldenHarperPin.SPELL] });
    setItemCastDetails(data, {
      [GoldenHarperPin.SPELL]: {
        activation: { type: "action", value: 1, condition: "While wearing the pin, on yourself" },
        duration: { value: "", units: "perm" },
        range: { value: "", units: "self" },
        target: { affects: { type: "self", count: "", choice: false } },
      },
    });
  }

}
