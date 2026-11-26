import DDBEnricherData from "../data/DDBEnricherData";

/** A failed save deafens the target until the start of the caster's next turn. */
export default class Concussion extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Concussion: Deafened",
        statuses: ["Deafened"],
        options: {
          expiry: "sourceStart",
          description: "Deafened until the start of the caster's next turn.",
        },
      },
    ];
  }

}
