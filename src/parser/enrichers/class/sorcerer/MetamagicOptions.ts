import DDBEnricherData from "../../data/DDBEnricherData";

export default class MetamagicOptions extends DDBEnricherData {

  // each pick is built from its DDB action ("Metamagic: Careful Spell"), not as a choice option
  override get noChoiceBuild(): boolean {
    return true;
  }

}
