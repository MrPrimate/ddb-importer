import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * The 2014 Metamagic feature holds the metamagic choices itself (2024 moves them to Metamagic
 * Options). Each pick is built as its own document from DDB's "Metamagic - Careful Spell" action
 * and offered through this feature's ItemChoice advancement, as the SRD does, so the parent takes
 * neither the option documents nor the option actions as activities of its own.
 */
export default class Metamagic extends DDBEnricherData {

  override get noChoiceBuild(): boolean {
    return true;
  }

}
