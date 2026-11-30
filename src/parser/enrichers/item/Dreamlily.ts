import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Dreamlily: a creature that consumes a dose is poisoned for 1 hour, and while poisoned this way
 * is immune to fear (the frightened condition) and drops to 1 hit point instead of 0 the first
 * time it would drop to 0 without being killed outright. That last part has no dnd5e hook and is by
 * hand. The parsed drink keeps its dose and hour; it now applies the effect.
 */
export default class Dreamlily extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { name: "Consume", noeffect: false };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dreamlily",
        statuses: ["Poisoned"],
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("frightened", 20, "system.traits.ci.value")],
        // a creature immune to Poisoned is not poisoned by the dose, so gains no fear immunity either;
        // dnd5e checks this before effects apply, so only immunity in the actor's own data counts
        data: {
          system: {
            conditions: DDBEnricherData.ChangeHelper.conditions({ o: "NOT", v: { k: "traits.ci.value", o: "has", v: "poisoned" } }),
          },
        },
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Poisoned for 1 hour. While poisoned this way you are immune to fear, and the first time you drop to 0 hit points without being killed outright, you drop to 1 hit point instead (by hand).",
        },
      },
    ];
  }

}
