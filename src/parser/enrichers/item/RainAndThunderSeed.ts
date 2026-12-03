import IllusionSeed from "./_IllusionSeed";

/**
 * Rain and Thunder Seed (Book of Ebon Tides): used outdoors, it gives control of the weather within 5
 * miles for 1d8 hours (always less pleasant), rolled on the throw.
 */
export default class RainAndThunderSeed extends IllusionSeed {

  get creates(): string {
    return "used outdoors, you control the weather within 5 miles, shifting it within 30 minutes and only ever making it colder, rainier or windier; control weather or counterspell ends it";
  }

  override get throwRoll(): { formula: string; name: string } {
    return { formula: "1d8", name: "Hours of Control" };
  }

  override get lasts(): string {
    return "1d8 hours";
  }

}
