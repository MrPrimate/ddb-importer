import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Instead of dropping to 0 Hit Points the caster is left with Hit Points equal to their
 * spellcasting modifier (set by hand) and is Invisible beside an illusory corpse, which DDB's Study
 * Check examines. The Invisibility ends on the Attack action, a healing spell or any harmful
 * action: DAE ends it after an attack, the rest is by hand.
 */
export default class BragisTheatricalFall extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      // DDB's Study Check sits beside the cast and keeps its own name and no effect
      primaryOnly: true,
      data: { sort: 1 },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bragi's Theatrical Fall: Invisible",
        activityMatch: "Cast",
        statuses: ["Invisible"],
        daeSpecialDurations: ["1Attack"],
        options: {
          expiry: null,
          description: "You were reduced to Hit Points equal to your spellcasting modifier rather than 0, and an illusion of your corpse lies where you fell. You are Invisible until you take the Attack action, cast a spell that restores Hit Points, or take any action that harms a creature.",
        },
      },
    ];
  }

}
