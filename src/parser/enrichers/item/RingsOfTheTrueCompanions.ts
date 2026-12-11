import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, instantDuration, limitedUses, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Rings of the True Companions (The Griffon's Saddlebag: Book Two): when another creature you can see
 * wearing one of the set drops to 0 hit points, your reaction drops it to 1 instead, attuned or not
 * (Hold On, DDB's reaction renamed, once per dawn from its own use). Attuned alone, the ring has 3
 * charges, 1d3 back at dawn (DDB's); each further attuned wearer adds 2 charges and 2 regained, up to 9
 * shared (by hand). An action and a charge cast cure wounds (DDB's cast; spellcasting modifier +3),
 * reaching 30 feet to another wearer. More attuned wearers add: a bonus action cast on another wearer
 * once a turn (2), 60 feet and a slot one level higher per extra charge up to 4th (3), and 1d4 + 1
 * temporary hit points for you per charge spent (4 or more, Companion's Vigor).
 */
export default class RingsOfTheTrueCompanions extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Hold On",
      activationType: "reaction",
      activationCondition: "Another creature you can see that is also wearing one of the rings drops to 0 hit points: it drops to 1 hit point instead. Usable without attunement. Once used by any wearer, no ring of the set can use it again until the next dawn (mark the other rings' uses by hand)",
      overrideActivation: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      // the text grants it to unattuned wearers
      requireMagic: false,
      data: {
        uses: limitedUses({ max: "1", period: "dawn" }),
        range: specialRange("A creature you can see"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature wearing one of the rings",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Companion's Vigor", DDBEnricherData.basicDamagePart({ customFormula: "(@scaling)d4 + @scaling", types: ["temphp"] }), {
        activationType: "special",
        condition: "With 4 or more attuned wearers, when you cast cure wounds from the rings on another wearer: scale it to the charges spent (1d4 + 1 each)",
        scalingMax: "4",
        selfTarget: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Cure Wounds": {
        activation: actionActivation("Your spellcasting modifier for the spell is +3: adjust the healing by hand if yours differs. Range 30 feet on another wearer of the rings; with more attuned wearers, a bonus action once a turn (2), 60 feet and a slot one level higher per extra charge up to 4th level (3). The attuned rings share one pool: set its maximum to 3 plus 2 per attuned wearer after the first (up to 9) and its dawn recovery to 1d3 plus 2 per such wearer, and spend charges from one ring's pool by hand"),
      },
    });
    // 3 attuned wearers: one extra charge per level above 1st, up to 4th
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast" || !activity.name?.startsWith("Cure Wounds")) continue;
      foundry.utils.setProperty(activity, "consumption.scaling", { allowed: true, max: "4" });
      for (const target of activity.consumption?.targets ?? []) {
        if (target.type === "itemUses") target.scaling = { mode: "amount", formula: "1" };
      }
    }
  }

}
