import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Ol' Stumpy (The Griffon's Saddlebag: Book Two): every hit deals an extra 1d4 poison (on the maul's
 * attack, in place of DDB's restricted attack), maximised against fey. AC5e maximises the poison roll;
 * the macro activity works it out for tables without AC5e.
 */
export default class OlStumpy extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ includeBase: true, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["poison"] })] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      DDBEnricherData.maximumDamageActivity({
        condition: "When you hit a Fey",
        parameters: { title: "Maximum Poison Damage", thisItem: true, damageTypes: ["poison"] },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        // DDB restricts the extra poison to fey, which only maximises it
        for (const [id, activity] of Object.entries(activities)) {
          if (activity.name?.startsWith("Restriction: ")) delete activities[id];
        }
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      DDBEnricherData.maximumDamageEffect({
        name: "Ol' Stumpy: Fey",
        description: "The extra Poison damage is maximized against Fey.",
        condition: `${DDBEnricherData.ChangeHelper.ac5eSelfItemCondition()} && opponentActor.creatureType.includes('fey')`,
        addTo: "poison",
      }),
    ];
  }

}
