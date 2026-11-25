import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A reaction to an attack against the caster: that attack has Disadvantage (a midi or AC5e grant
 * used up by the one attack; without either it is applied by hand), and the caster resists radiant
 * damage until the start of their next turn.
 */
export default class ShadowArmor extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      activationType: "reaction",
      activationCondition: "A creature makes an attack roll against you",
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: `${this.name}: Attack Disadvantage (midi)`,
        options: {
          durationSeconds: 1,
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all"),
        ],
        midiOnly: true,
        daeSpecialDurations: ["isAttacked"],
      },
      {
        name: `${this.name}: Attack Disadvantage (AC5e)`,
        ac5eOnly: true,
        options: {
          expiry: "sourceStart",
          description: "The triggering attack against you has Disadvantage.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once; description=Shadow Armor", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
      },
      {
        name: `${this.name}: Radiant Resistance`,
        options: {
          // "you have resistance to radiant damage until the start of your next turn"
          expiry: "sourceStart",
          description: "Resistance to radiant damage until the start of your next turn. The triggering attack against you has Disadvantage.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.damageResistanceChange("radiant"),
        ],
      },
    ];
  }

}
