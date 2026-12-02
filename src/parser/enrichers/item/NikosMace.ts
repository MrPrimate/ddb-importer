import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Niko's Mace: 6 charges, 1d6 back at dawn (DDB's), and 1 charge casts Summon Celestial with a +9
 * spell attack bonus; the cast DDB ships carries no attack bonus. The cast is built when DDB ships
 * none, and a spell missing from the compendium leaves a "Cast Summon Celestial" utility spending the
 * charge in its place.
 */
export default class NikosMace extends DDBEnricherData {

  static SPELL = "Summon Celestial";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks([{ spell: NikosMace.SPELL, charges: 1, condition: "+9 to hit with its spell attacks" }]),
      ...(shippedItemSpellNames(this).includes(NikosMace.SPELL) ? [] : [itemCast(NikosMace.SPELL, { charges: 1, attack: 9 })]),
    ];
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, [NikosMace.SPELL]);
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, [{ spell: NikosMace.SPELL, charges: 1 }]);
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type !== "cast" || !(activity.name ?? "").startsWith(NikosMace.SPELL)) continue;
      const save = foundry.utils.getProperty(activity, "spell.challenge.save") as string | null | undefined;
      foundry.utils.setProperty(activity, "spell.challenge", { attack: "9", save: save ?? null, override: true });
    }
  }

}
