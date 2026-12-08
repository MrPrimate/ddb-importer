import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Keys to the Sandcastle (Obojima: Tales from the Tall Grass): 50 charges; spend one as an action to
 * cast Sand Structure. The item-spell cast carries the charge; the bare action utility the parse
 * built beside it did nothing, so it is not built.
 */
export default class KeysToTheSandcastle extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

}
