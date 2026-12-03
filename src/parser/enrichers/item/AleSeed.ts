import IllusionSeed from "./_IllusionSeed";

/** Ale Seed (Book of Ebon Tides): an illusion seed that becomes a cask of ale. */
export default class AleSeed extends IllusionSeed {

  get creates(): string {
    return "it becomes a small cask of wholesome ale, about 4 gallons, with 4 tankards";
  }

}
