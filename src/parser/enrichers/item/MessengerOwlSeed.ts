import IllusionSeed from "./_IllusionSeed";

/** Messenger Owl Seed (Book of Ebon Tides): an illusion seed that becomes a talking messenger owl. */
export default class MessengerOwlSeed extends IllusionSeed {

  get creates(): string {
    return "it becomes an owl (Intelligence 14, speaks Common and Umbral) that carries a spoken message and up to 1 pound up to 30 miles, then waits up to 4 hours for a reply";
  }

}
