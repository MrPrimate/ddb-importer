import IllusionSeed from "./_IllusionSeed";

/**
 * Dragon Seed (Book of Ebon Tides): an illusion seed that becomes a dragon from a d20 table (rolled
 * on the throw) which befriends you for 24 hours; after each further 24 hours you make a Charisma
 * save against the table's DC for that dragon, and on a failure it vanishes.
 */
export default class DragonSeed extends IllusionSeed {

  get creates(): string {
    return "it becomes the dragon rolled on the table, which considers you a friend and keeps you company; in the Shadow Realm, after the first 24 hours make a Charisma saving throw against the DC in its table row every 24 hours, and on a failure it vanishes";
  }

  override get throwRoll(): { formula: string; name: string } {
    return { formula: "1d20", name: "Dragon Type" };
  }

  override get lasts(): string {
    return "In the Shadow Realm: 24 hours, then until a failed Charisma save every 24 hours. Elsewhere: 2d12 hours";
  }

}
