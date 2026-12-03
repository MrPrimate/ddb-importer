import IllusionSeed from "./_IllusionSeed";

/** Stallion Seed (Book of Ebon Tides): an illusion seed that becomes a talking courser. */
export default class StallionSeed extends IllusionSeed {

  get creates(): string {
    return "it becomes a swift courser (Intelligence 14, speaks Common and Umbral) that carries you up to 30 miles; in combat it acts as a warhorse and flees with you at the first opportunity";
  }

}
