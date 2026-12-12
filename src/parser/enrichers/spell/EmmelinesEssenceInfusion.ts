import DDBEnricherData from "../data/DDBEnricherData";
import { weaponRestrictions } from "../data/ActivityShapes";

/**
 * Cast enchants one nonmagical weapon, which becomes magical and requires Attunement, with the
 * benefit of the creature type whose blood was used: one enchantment per type. The extra damage
 * and Dragon's 19-20 critical range are automated; the telepathy, light, teleport, Fiend's damage
 * swap and the Advantage against Frightened are text. The spell lasting as long as the Attunement
 * is by hand.
 */
export default class EmmelinesEssenceInfusion extends DDBEnricherData {

  static BLOODS: { type: string; description: string; damage?: [string, string]; changes?: IActiveEffectChangeData[] }[] = [
    {
      type: "Aberration",
      damage: ["1d6", "psychic"],
      description: "Attacks with this weapon deal an extra 1d6 Psychic damage on a hit. You can speak telepathically with any creature this weapon has damaged in the last 24 hours while you are on the same plane.",
    },
    {
      type: "Celestial",
      damage: ["1d6", "radiant"],
      description: "Attacks with this weapon deal an extra 1d6 Radiant damage on a hit. As a Bonus Action, you can make the weapon shed Bright Light in a 30-foot radius and Dim Light for 30 feet more, or end the light.",
    },
    {
      type: "Dragon",
      description: "Attack rolls with this weapon score a Critical Hit on a 19 or 20, and you have Advantage on saving throws to avoid or end the Frightened condition.",
      changes: [DDBEnricherData.ChangeHelper.overrideChange("19", 20, "activities[attack].attack.critical.threshold")],
    },
    {
      type: "Fey",
      damage: ["1d4", "force"],
      description: "Attacks with this weapon deal an extra 1d4 Force damage on a hit. Once per turn when you hit a creature within 30 feet with it, you can teleport to an unoccupied space you can see within 5 feet of that creature.",
    },
    {
      type: "Fiend",
      damage: ["1d6", "necrotic"],
      description: "Attacks with this weapon deal an extra 1d6 Necrotic damage on a hit. As a Bonus Action, you can change the extra damage to Cold or Fire.",
    },
  ];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        restrictions: weaponRestrictions(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return EmmelinesEssenceInfusion.BLOODS.map((blood): IDDBEffectHint => ({
      type: "enchant",
      name: `Essence Infusion: ${blood.type}`,
      magicalBonus: {
        makeMagical: true,
        bonus: null,
        nameAddition: `${blood.type} Essence`,
      },
      options: {
        // the enchantment lasts while the caster stays attuned, and becomes permanent after a year
        durationSeconds: null,
        description: blood.description,
      },
      changes: [
        DDBEnricherData.ChangeHelper.overrideChange("required", 20, "system.attunement"),
        ...(blood.damage
          ? [DDBEnricherData.ChangeHelper.unsignedAddChange(`[["${blood.damage[0]}[${blood.damage[1]}]", "${blood.damage[1]}"]]`, 20, "system.damage.parts")]
          : []),
        ...(blood.changes ?? []),
      ],
    }));
  }

}
