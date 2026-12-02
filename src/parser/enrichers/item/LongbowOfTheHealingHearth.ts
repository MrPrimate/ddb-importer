import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCast, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Longbow of the Healing Hearth (Bigby Presents: Glory of the Giants): a +3 longbow (DDB's) that
 * makes its own arrows (the ammunition property is dropped, so arrows carried are fired by hand). 8
 * charges, 1d4 + 1 at dawn, kept spent across a re-import. Curative Arrow (1 charge, once per turn,
 * in place of an attack): it hits one creature within 150 feet, which spends one of its own Hit
 * Dice and regains the roll plus your Wisdom modifier (minimum 1); the heal rolls your part and
 * says to add the target's die. Spells at DC 18: create food and water (1), warding bond (2),
 * guardian of faith (3).
 */
export default class LongbowOfTheHealingHearth extends DDBEnricherData {

  static CASTS = [
    { spell: "Create Food and Water", charges: 1, dc: 18 },
    { spell: "Warding Bond", charges: 2, dc: 18 },
    { spell: "Guardian of Faith", charges: 3, dc: 18 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemActivity("Curative Arrow", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "special",
        activationCondition: "Once per turn, in place of one attack of the Attack action; it hits. The target spends and rolls one of its Hit Dice and adds the roll (with none left, nothing happens)",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        targetType: "creature",
        targetCount: "1",
        data: {
          range: { value: "150", units: "ft", special: "", override: true },
          healing: DDBEnricherData.basicDamagePart({ customFormula: "max(@abilities.wis.mod, 1)", type: "healing" }),
        },
      }),
      ...LongbowOfTheHealingHearth.CASTS
        .filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges, dc: cast.dc })),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "8", [{ period: "dawn", type: "formula", formula: "1d4 + 1" }]),
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[]; ammunition?: { type?: string } };
        system.properties = (system.properties ?? []).filter((property) => property !== "amm");
        if (system.ammunition) system.ammunition.type = "";
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, LongbowOfTheHealingHearth.CASTS);
  }

}
