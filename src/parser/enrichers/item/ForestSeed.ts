import IllusionSeed from "./_IllusionSeed";

/**
 * Forest Seed (Book of Ebon Tides): an illusion seed that becomes a forest sized by an Intelligence
 * (Nature) or Wisdom (Survival) check against the book's table, from a copse to a woodland over 50
 * miles across.
 */
export default class ForestSeed extends IllusionSeed {

  get creates(): string {
    return "it becomes a forest whose size is set by your Intelligence (Nature) or Wisdom (Survival) check, read against the table";
  }

  override get throwCheck(): string[] {
    return ["nat", "sur"];
  }

}
