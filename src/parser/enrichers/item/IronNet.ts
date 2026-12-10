import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Iron Net (Grim Hollow): thrown in place of an attack at a creature within 10 feet, a Dexterity
 * save (DC 8 + Dexterity modifier + Proficiency Bonus, dnd5e's "dex" calculation) or Restrained until
 * it escapes (a DC 15 Strength (Athletics) check, DDB's Escape Check). A Huge or larger target
 * succeeds automatically. The net is recovered, so throwing it spends nothing; the parse also read
 * "within 10 feet" as a 5-foot area.
 */
export default class IronNet extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw Net",
      primaryOnly: true,
      noConsumeTargets: true,
      noTemplate: true,
      activationCondition: "In place of one attack of the Attack action. A Huge or larger target succeeds automatically",
      data: {
        range: { value: "10", units: "ft", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "1", type: "creature", choice: false, special: "You can see" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
        duration: specialDuration("Until it escapes or the net is destroyed (AC 13, 15 HP)"),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Iron Net",
      statuses: ["Restrained"],
      activityMatch: "Throw Net",
      options: {
        transfer: false,
        durationSeconds: null,
        description: "You are &Reference[Restrained] by an Iron Net until you or a creature within 5 feet escapes with a DC 15 Strength (Athletics) check as an action, or the net is destroyed (AC 13; 15 HP; Immunity to Bludgeoning, Poison and Psychic damage).",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    // the net is not spent when thrown
    return { data: { system: { uses: { max: "", spent: 0, recovery: [] } } } };
  }

}
