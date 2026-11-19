import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Lightning Caster, the "Immediate Response" DDB action. DDB gives it a Reaction
 * activation, but the reaction is the spell's own casting time; the benefit is that the spell
 * expends no slot, once per Long Rest.
 */
export default class ImmediateResponse extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You cast a spell as a Reaction: it doesn't expend a spell slot",
    };
  }

}
