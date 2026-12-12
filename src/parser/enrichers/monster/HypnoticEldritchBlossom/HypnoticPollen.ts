import DDBEnricherData from "../../data/DDBEnricherData";
import { selfRange, targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * Hypnotic Pollen: "a cloud of glittering pollen out to a radius of 30 feet" is an area around the
 * blossom, which the parser does not read. Where the charm also ends when the creature takes damage
 * (the 2014 printing), the parser's Charmed effect is rebuilt with DAE's isDamaged, which midi-qol
 * processes; otherwise damage ends it by hand. Approaching the blossom and being shaken out of the
 * stupor are by hand.
 */
export default class HypnoticPollen extends DDBEnricherData {

  get endsOnDamage(): boolean {
    return (/\bif it takes any damage\b/i).test(this.ddbParser?.strippedHtml ?? "");
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        range: selfRange(),
        target: targetPatch({
          type: "creature",
          count: "",
          template: templatePatch({ type: "radius", size: "30", units: "ft" }),
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return this.endsOnDamage;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.endsOnDamage) return [];
    return [
      {
        name: "Status: Charmed",
        statuses: ["Charmed", "Incapacitated"],
        activityTypesMatch: ["save"],
        daeSpecialDurations: ["isDamaged"],
        options: {
          durationSeconds: 60,
          description: "Charmed and Incapacitated for 1 minute, moving as close to the blossom as it can. It ends early if the creature takes damage or another creature uses an action to shake it out of its stupor.",
        },
      },
    ];
  }

}
