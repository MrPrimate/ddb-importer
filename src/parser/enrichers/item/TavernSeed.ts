import IllusionSeed from "./_IllusionSeed";

/** Tavern Seed (Book of Ebon Tides): used outdoors, an illusion seed that becomes a staffed tavern. */
export default class TavernSeed extends IllusionSeed {

  get creates(): string {
    return "used outdoors, it becomes a small staffed tavern of about 40 by 20 feet in the local style (with stables when combined with a road seed)";
  }

}
