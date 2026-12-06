import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Inexhaustible Armor (Monsters of Drakkenheim), every armor: while attuned you gain an extra use of
 * Second Wind (by hand), and when you use Second Wind you regain an extra 3d6 Hit Points and can end
 * one of Blinded, Charmed, Dazed, Deafened, Frightened, Immobilized, Poisoned, Slowed or Staggered on
 * yourself. DDB's 3d6 heal is kept as a self heal triggered by Second Wind, shown only while
 * attuned; the condition is removed by hand.
 */
export default class InexhaustibleArmor extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Inexhaustible Second Wind",
      noConsumeTargets: true,
      activationType: "special",
      activationCondition: "When you use your Second Wind: regain an extra 3d6 Hit Points, and you can end one of Blinded, Charmed, Dazed, Deafened, Frightened, Immobilized, Poisoned, Slowed or Staggered on yourself",
      overrideActivation: true,
      targetType: "self",
      noTemplate: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        healing: DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "healing" }),
        visibility: { requireMagic: true } as I5eActivity["visibility"],
      },
    };
  }

}
