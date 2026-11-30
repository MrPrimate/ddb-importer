import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The Eberron, Khyber and Siberys dragonshards: raw trade goods and components (dust for spell
 * components, a Khyber shard holding a bound elemental). The parsed utility spent the shard's one
 * use, deleting it; it is kept as a description that spends nothing.
 */
export default class Dragonshard extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { noConsumeTargets: true };
  }

}
