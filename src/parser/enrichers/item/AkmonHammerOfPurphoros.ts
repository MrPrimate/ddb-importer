import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Akmon, Hammer of Purphoros (Mythic Odysseys of Theros): +3 and an extra 3d10 fire on a hit, fire
 * resistance, exhaustion immunity and smith's tools proficiency while held (DDB's modifiers), and
 * advantage on smith's tools checks (built here; DDB has no modifier for it). An
 * action casts animate objects, heat metal, fabricate, magic weapon, mending or shatter (save DC
 * 18), each once per dusk. A live munch ships the casts spending pooled item uses (the capture has
 * none, so they are built here), and they take the same per-dusk uses. The piety blessings are random artifact
 * properties, built for the DM by the artifact property tables.
 */
export default class AkmonHammerOfPurphoros extends DDBEnricherData {

  static SPELLS = ["Animate Objects", "Heat Metal", "Fabricate", "Magic Weapon", "Mending", "Shatter"];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return AkmonHammerOfPurphoros.SPELLS
      .filter((spell) => !shipped.includes(spell))
      .map((spell) => itemCast(spell, { dc: 18, perPeriod: "dusk" }));
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: AkmonHammerOfPurphoros.SPELLS, period: "dusk" });
    // "you can use an action to cast": heat metal and magic weapon are bonus actions, fabricate
    // and mending take longer
    setItemCastDetails(data, Object.fromEntries(AkmonHammerOfPurphoros.SPELLS.map((spell) => [
      spell,
      { dc: 18, activation: { type: "action", value: 1, condition: "While the hammer is on your person" } },
    ])));
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Akmon: Smith's Tools",
        changes: [
          DDBEnricherData.ChangeHelper.rollModeChange(
            "system.tools.smith.roll.mode", DDBEnricherData.ChangeHelper.ADVANTAGE,
          ),
        ],
        options: {
          transfer: true,
        },
      },
    ];
  }

  // each property has its own use, and DDB's shipped casts arrive spending pooled item uses
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } };
  }

}
