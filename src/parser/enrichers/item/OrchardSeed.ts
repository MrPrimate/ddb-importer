import IllusionSeed from "./_IllusionSeed";

/**
 * Orchard Seed (Book of Ebon Tides): an illusion seed that becomes an orchard sized by an
 * Intelligence (Nature) or Wisdom (Survival) check against the book's table, from two nut trees to
 * an orchard whose fruit acts as a long rest.
 */
export default class OrchardSeed extends IllusionSeed {

  get creates(): string {
    return "it becomes an orchard whose size and fruit are set by your Intelligence (Nature) or Wisdom (Survival) check, read against the table";
  }

  override get throwCheck(): string[] {
    return ["nat", "sur"];
  }

}
