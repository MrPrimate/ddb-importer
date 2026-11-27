import DDBEnricherData from "../data/DDBEnricherData";

/** The target has Resistance to Bludgeoning, Piercing and Slashing damage until the end of the caster's next turn. */
export default class StoneBones extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Stone Bones",
        options: {
          expiry: "sourceEnd",
          description: "You have Resistance to Bludgeoning, Piercing and Slashing damage until the end of the caster's next turn.",
        },
        changes: ["bludgeoning", "piercing", "slashing"].map((type) => DDBEnricherData.ChangeHelper.damageResistanceChange(type)),
      },
    ];
  }

}
