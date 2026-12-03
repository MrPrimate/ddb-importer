import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks, dropCastFallback, dropCastFallbacks, itemCast, itemFeature, itemUses, optinCheckAdvantage, setItemCastCharges,
  setItemCastDetails, setItemCastUses, shippedItemSpellNames,
} from "./_ItemActivities";

/**
 * Hecate's Dagger (Book of Ebon Tides): a +3 dagger (DDB's bonus). Once per day it casts geas on a
 * cleric, paladin or devout follower of Hecate (its own use), and once per day either ebon tide or
 * dimension door (the item's one daily use, shared). Speaking Hecate's name gives Advantage on your
 * counterspell rolls: an AC5e opt-in on the spellcasting ability checks.
 */
export default class HecatesDagger extends DDBEnricherData {

  static GEAS = "Geas";

  static SHADOWS = [
    { spell: "Ebon Tide", charges: 1 },
    { spell: "Dimension Door", charges: 1 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    // geas keeps its own 1-minute casting time
    const geasFallback = itemFeature(`Cast ${HecatesDagger.GEAS}`, {
      activationType: "minute",
      condition: "Cast geas on a cleric, paladin, or devout follower of Hecate",
      period: "day",
    });
    foundry.utils.setProperty(geasFallback, "overrides.data.visibility.requireMagic", true);
    return [
      geasFallback,
      ...(shipped.includes(HecatesDagger.GEAS) ? [] : [itemCast(HecatesDagger.GEAS, { perPeriod: "day" })]),
      ...castFallbacks(HecatesDagger.SHADOWS.map((cast) => ({ ...cast, condition: "Control Shadows: ebon tide or dimension door, once per day between them" }))),
      ...HecatesDagger.SHADOWS.filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return optinCheckAdvantage(
      "Hecate's Dagger: Hecate's Name",
      ["int", "wis", "cha"],
      "Counterspell ability check after speaking Hecate's name",
      "Speaking Hecate's name while wielding the dagger, your counterspell rolls have Advantage.",
    );
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, HecatesDagger.SHADOWS);
    // a cast DDB ships with the dagger brings its own consumption: put geas on its own daily use
    setItemCastUses(this.data, { limited: [HecatesDagger.GEAS], period: "day" });
    setItemCastDetails(this.data, {
      [HecatesDagger.GEAS]: { activation: { type: "minute", value: 1, condition: "Only on a cleric, paladin, or devout follower of Hecate" } },
    });
    dropCastFallback(this, HecatesDagger.GEAS, `Cast ${HecatesDagger.GEAS}`);
    dropCastFallbacks(this, HecatesDagger.SHADOWS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return {
      // Control Shadows' shared daily use; DDB sends the item no limited use
      ...itemUses(this, "1", [{ period: "day", type: "recoverAll", formula: "" }]),
      retainActivityUseSpent: true,
    };
  }

}
