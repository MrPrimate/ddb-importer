import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { itemUses } from "./_ItemActivities";

/**
 * Mind Crystal (Phandelver and Below: The Shattered Obelisk), every type: when you cast a spell
 * with a casting time of an action while holding it, modify that casting as the crystal's type
 * says (not alongside Metamagic or another crystal); it then becomes a nonmagical 50 gp gem. One use
 * with no recovery; the modification is the activity's condition, applied by hand. The Quickened
 * crystal's "1 bonus action" is the spell's new casting time, not the crystal's (DDB parsed it as
 * a bonus action).
 */
export default class MindCrystal extends DDBEnricherData {

  static EFFECTS: Record<string, string> = {
    Careful: "Up to three creatures you choose automatically succeed on their saving throws against the spell",
    Distant: "A range of 5 feet or more (not self) increases by 100 feet; a range of touch becomes 30 feet",
    Empowered: "When you roll the spell's damage, reroll up to three of the dice and use the new rolls",
    Extended: "A duration of 1 minute or longer doubles, to at most 24 hours",
    Heightened: "One creature the spell affects has Disadvantage on its first saving throw against it",
    Quickened: "The spell's casting time becomes a bonus action",
    Subtle: "Cast the spell without its somatic or verbal components",
  };

  /** From DDB's own name, which a legacy postfix or a character's rename does not change. */
  get crystalType(): string | undefined {
    const name = (this.ddbParser as DDBItem | undefined)?.ddbDefinition?.name ?? this.data.name ?? "";
    return Object.keys(MindCrystal.EFFECTS).find((type) => name.includes(`(${type})`));
  }

  override get activity(): IDDBActivityData {
    const variant = this.crystalType;
    const effect = variant ? MindCrystal.EFFECTS[variant] : undefined;
    return {
      name: variant ? `${variant} Crystal` : "Use the Crystal",
      activationType: "special",
      activationCondition: `When you cast a spell with a casting time of an action while holding the crystal (not with Metamagic): ${effect ?? "modify it as the crystal's type says"}. The crystal becomes a nonmagical 50 gp gem`,
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
