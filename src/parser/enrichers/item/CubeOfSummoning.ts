import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Cube of Summoning (2024 Dungeon Master's Guide): once per dawn, winding it casts one of six summon
 * spells at level 5 (save DC 17, +9 attack) without Concentration, rolled on a d6 table. As on the
 * official item each spell is its own cast spending the cube's use; the casts DDB ships spend nothing,
 * so they replace the parsed utility that spent it. A spell missing from the compendium leaves a
 * "Cast <Spell>" utility spending the use in its place.
 */
export default class CubeOfSummoning extends DDBEnricherData {

  static SPELLS = [
    "Summon Aberration",
    "Summon Beast",
    "Summon Construct",
    "Summon Dragon",
    "Summon Elemental",
    "Summon Fey",
  ];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks(CubeOfSummoning.SPELLS.map((spell) => ({ spell, charges: 1, dc: 17, condition: "at level 5, +9 to hit, without Concentration" }))),
      ...CubeOfSummoning.SPELLS
        .filter((spell) => !shipped.includes(spell))
        .map((spell) => itemCast(spell, { charges: 1, dc: 17, attack: 9, level: 5 })),
    ];
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, CubeOfSummoning.SPELLS);
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, CubeOfSummoning.SPELLS.map((spell) => ({ spell, charges: 1, dc: 17 })));
    setItemCastDetails(data, Object.fromEntries(CubeOfSummoning.SPELLS.map((spell) => [spell, {
      activation: { type: "action", value: 1, condition: "Roll 1d6 for the spell: 1 Aberration, 2 Beast, 3 Construct, 4 Dragon, 5 Elemental, 6 Fey" },
      level: 5,
      ignoreProperties: ["concentration"],
    }])));
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type !== "cast") continue;
      foundry.utils.setProperty(activity, "spell.challenge.attack", "9");
    }
  }

}
