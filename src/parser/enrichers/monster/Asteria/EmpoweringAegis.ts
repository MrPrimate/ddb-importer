import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A spectral shield orbits one creature within 60 feet until the start of Asteria's next turn: it
 * has Half Cover, Immunity to the Frightened condition and Advantage on weapon attack rolls.
 */
export default class EmpoweringAegis extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return { noTemplate: true, targetType: "creature", targetCount: "1" };
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bhas half cover\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const frightened = (/\bimmune to the frightened condition\b/i).test(this.text);
    const advantage = (/\bmakes weapon attack rolls with advantage\b/i).test(this.text);
    return [
      {
        name: "Empowering Aegis",
        statuses: ["coverHalf"],
        changes: [
          ...(frightened ? [C.conditionImmunityChange("frightened")] : []),
          ...(advantage ? [C.advantageAttackChange("mwak"), C.advantageAttackChange("rwak")] : []),
        ],
        options: {
          expiry: "sourceStart",
          description: "Half Cover, Immunity to the Frightened condition and Advantage on weapon attack rolls until the start of Asteria's next turn.",
        },
      },
    ];
  }

}
