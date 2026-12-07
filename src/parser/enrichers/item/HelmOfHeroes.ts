import DDBEnricherData from "../data/DDBEnricherData";
import EffectGenerator from "../effects/EffectGenerator";
import { itemHeal } from "./_ItemActivities";

/**
 * Helm of Heroes (The Griffon's Saddlebag: Book One): +1 AC while you wear no armor (a Shield is fine),
 * DDB's always-on bonus gated on dnd5e 6.1's equipped armor. Unarmored, rolling a 20 on the d20 for an
 * attack roll makes it glimmer for 1 minute (Glimmer): you and allies within 10 feet are immune to
 * Frightened, and at the start of each of your turns you gain Temporary Hit Points equal to half your
 * level (Glimmer: Temporary Hit Points).
 */
export default class HelmOfHeroes extends DDBEnricherData {

  static GLIMMER = "Glimmer";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: HelmOfHeroes.GLIMMER,
      activationType: "special",
      activationCondition: "You roll a 20 on the d20 for an attack roll while you aren't wearing armor",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "ally",
      overrideTarget: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          affects: { type: "ally", count: "", choice: false, special: "You and your allies within 10 feet" },
          template: { type: "radius", size: "10", count: "1", contiguous: false, units: "ft" },
        },
        duration: { value: "1", units: "minute", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal(`${HelmOfHeroes.GLIMMER}: Temporary Hit Points`, DDBEnricherData.basicDamagePart({ customFormula: "floor(@details.level / 2)", types: ["temphp"] }), {
        condition: "At the start of each of your turns while the helm glimmers",
        selfTarget: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const ac = helper.unsignedAddChange("1", 18, "system.attributes.ac.bonus");
    // null before dnd5e 6.1, which knows the equipped armor only after effects apply
    const unarmored = EffectGenerator.UNARMORED_AC_CONDITION;
    if (unarmored) ac.conditions = helper.conditions([unarmored]);
    return [
      {
        name: "Helm of Heroes",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "+1 bonus to AC while you wear no armor. You can still use a Shield." },
        changes: [ac],
      },
      {
        name: "Helm of Heroes: Glimmer",
        activityMatch: HelmOfHeroes.GLIMMER,
        changes: [helper.conditionImmunityChange("frightened")],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Immune to the Frightened condition while within 10 feet of the glimmering helm. Its wearer also gains Temporary Hit Points equal to half their level at the start of each of their turns.",
        },
      },
    ];
  }

}
