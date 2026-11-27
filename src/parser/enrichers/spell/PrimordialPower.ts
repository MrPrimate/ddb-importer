import DDBEnricherData from "../data/DDBEnricherData";

/**
 * One effect per element, picked on the card (midi asks for one), each also giving Primordial. Earth's Advantage against
 * being moved or knocked Prone, Coldfire's Bonus Action healing and Fire's Reaction attack are text.
 */
export default class PrimordialPower extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        midiProperties: { chooseEffects: true },
      },
    };
  }

  static ELEMENTS: { name: string; description: string; changes: IActiveEffectChangeData[] }[] = [
    {
      name: "Air",
      description: "You have Resistance to Lightning and Thunder damage and a Fly Speed of 30 feet.",
      changes: [
        DDBEnricherData.ChangeHelper.damageResistanceChange("lightning"),
        DDBEnricherData.ChangeHelper.damageResistanceChange("thunder"),
        DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.movement.speeds.fly"),
      ],
    },
    {
      name: "Coldfire",
      description: "You have Resistance to Cold damage. As a Bonus Action, you can spend a Hit Point Die to regain Hit Points equal to the roll plus your Constitution modifier; you can't do so on the turn after you take Fire damage.",
      changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("cold")],
    },
    {
      name: "Earth",
      description: "You have Advantage on saving throws against being moved or knocked Prone, and Tremorsense with a range of 30 feet.",
      changes: [DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.senses.ranges.tremorsense")],
    },
    {
      name: "Fire",
      description: "You have Resistance to Fire damage. When a creature within 5 feet damages you, you can take a Reaction to make one melee attack against it with a weapon or an Unarmed Strike.",
      changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("fire")],
    },
    {
      name: "Water",
      description: "You have Resistance to Acid damage, can breathe underwater and have a Swim Speed of 60 feet.",
      changes: [
        DDBEnricherData.ChangeHelper.damageResistanceChange("acid"),
        DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.swim"),
      ],
    },
  ];

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return PrimordialPower.ELEMENTS.map((element): IDDBEffectHint => ({
      name: `Primordial Power: ${element.name}`,
      options: {
        description: `You can speak and understand Primordial. ${element.description}`,
      },
      changes: [
        DDBEnricherData.ChangeHelper.unsignedAddChange("primordial", 20, "system.traits.languages.value"),
        ...element.changes,
      ],
    }));
  }

}
