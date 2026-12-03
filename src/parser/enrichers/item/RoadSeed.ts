import IllusionSeed from "./_IllusionSeed";

/** Road Seed (Book of Ebon Tides): used outdoors, an illusion seed that lays up to 5 miles of road. */
export default class RoadSeed extends IllusionSeed {

  get creates(): string {
    return "used outdoors, it lays a well-built road up to 5 miles long through any terrain, with up to one bridge up to 50 feet across (twice as long with a tavern seed); an earthquake spell removes it";
  }

}
