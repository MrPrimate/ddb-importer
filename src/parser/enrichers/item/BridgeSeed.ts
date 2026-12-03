import IllusionSeed from "./_IllusionSeed";

/** Bridge Seed (Book of Ebon Tides): an illusion seed that becomes a bridge, lasting decades. */
export default class BridgeSeed extends IllusionSeed {

  get creates(): string {
    return "it becomes a wooden bridge with stone piers across water or a gap up to 40 feet wide; a creature in that space ends up standing on the bridge, unharmed";
  }

  override get lasts(): string {
    return "Decades, slowly decaying, unless flooded out or burnt";
  }

}
