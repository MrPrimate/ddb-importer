import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Valda's Spire Player Pack 2 Flex Caster, the "Downcast" DDB action: a spell cast with a
 * higher-level slot is cast at its base level instead and you regain an expended level 1 spell
 * slot, which the activity restores. dnd5e only clamps slot consumption at 0, so a flat -1 on a full
 * pool would raise it above its maximum; the cost is 0 when no level 1 slot is expended.
 */
export default class Downcast extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You cast a spell with a higher-level spell slot at its base level",
      additionalConsumptionTargets: [
        { type: "spellSlots", value: "max(-1, @spells.spell1.value - @spells.spell1.max)", target: "1", scaling: { mode: "", formula: "" } },
      ],
    };
  }

}
