import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Cube of Summoning (2024 Dungeon Master's Guide): once per dawn, winding it casts one of six summon
 * spells at level 5 (save DC 17, +9 attack) without Concentration, rolled on a d6 table. As on the
 * official item each spell is its own cast spending the cube's use: DDB's item spells or the ones read
 * from the description, which replace the parsed utility that spent it.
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

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, CubeOfSummoning.SPELLS.map((spell) => ({ spell, charges: 1, dc: 17 })));
    setItemCastDetails(data, Object.fromEntries(CubeOfSummoning.SPELLS.map((spell) => [spell, {
      activation: actionActivation("Roll 1d6 for the spell: 1 Aberration, 2 Beast, 3 Construct, 4 Dragon, 5 Elemental, 6 Fey"),
      level: 5,
      ignoreProperties: ["concentration"],
      attack: 9,
    }])));
  }
}
