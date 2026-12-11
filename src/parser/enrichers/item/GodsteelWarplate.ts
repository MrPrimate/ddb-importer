import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { activityActivation, instantDuration } from "../data/ActivityShapes";

/**
 * Godsteel Warplate (The Griffon's Saddlebag: Book Two): +1 plate (DDB's). The first time you don and
 * attune to it, and whenever you finish a long rest while attuned, you gain 50 temporary hit points
 * (a heal on the long rest; lost by hand if you remove the armor). While you have temporary hit
 * points, you have resistance to nonmagical damage: bludgeoning, piercing and slashing from
 * nonmagical attacks, the form dnd5e's magical bypass can express, suppressed while you have none.
 */
export default class GodsteelWarplate extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Godsteel Vitality", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        data: {
          healing: DDBEnricherData.basicDamagePart({ bonus: "50", types: ["temphp"] }),
          duration: instantDuration(),
        },
      }, {
        activationOverride: activityActivation({
          type: "longRest",
          condition: "Whenever you finish a long rest while attuned, and the first time you don and attune to the armor. You lose these temporary hit points if you remove the armor",
        }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Godsteel Warplate: Resilience",
        changes: [
          helper.damageResistanceChange("bludgeoning"),
          helper.damageResistanceChange("piercing"),
          helper.damageResistanceChange("slashing"),
          helper.addChange("mgc", 20, "system.traits.dr.bypasses"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While you have temporary hit points, you have resistance to nonmagical damage. The magical-attack bypass applies to all of your bludgeoning, piercing and slashing resistances while this effect is active.",
        },
        data: { system: { conditions: JSON.stringify({ k: "attributes.hp.temp", o: "gt", v: 0 }) } },
      },
    ];
  }

}
