import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Donjon's Sundering Sphere (The Book of Many Things): attached to a nonmagical melee weapon as part of
 * attuning, it makes the weapon a +1 magic weapon until your attunement ends (Attach the Sphere, a
 * self-standing enchantment that spends nothing). Isolating Smite, for the sphere's use per dawn: on a
 * hit, a DC 16 Charisma save or the creature is banished to a harmless demiplane until the end of its
 * next turn. Dimensional Anchor's Advantage stays in the description.
 */
export default class DonjonsSunderingSphere extends DDBEnricherData {

  static ATTACH = "Attach the Sphere";

  static SMITE = "Isolating Smite";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: DonjonsSunderingSphere.ATTACH,
      activationType: "special",
      activationCondition: "As part of attuning: press the sphere to the hilt of a nonmagical melee weapon; it detaches when your attunement ends (remove the enchantment then)",
      noConsumeTargets: true,
      data: {
        restrictions: { type: "weapon", categories: ["simpleM", "martialM"], allowMagical: false },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        activityMatch: DonjonsSunderingSphere.ATTACH,
        magicalBonus: {
          bonus: "1",
        },
        options: { durationSeconds: null, expiry: null },
      },
      {
        name: "Isolating Smite: Banished",
        activityMatch: DonjonsSunderingSphere.SMITE,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "targetEnd",
          description: "Banished to a harmless demiplane until the end of your next turn; you then reappear in the space you left or the nearest unoccupied space.",
        },
      },
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(DonjonsSunderingSphere.SMITE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "When you hit a creature with the weapon: on a failure it is banished until the end of its next turn",
        save: { ability: ["cha"], formula: "16" },
        charges: "1",
        data: {
          duration: { value: "", units: "spec", special: "Until the end of the target's next turn", override: true } as I5eActivity["duration"],
          range: { value: null, units: "spec", special: "The creature hit by the enchanted weapon", override: true } as I5eActivity["range"],
        },
      }),
    ];
  }

}
