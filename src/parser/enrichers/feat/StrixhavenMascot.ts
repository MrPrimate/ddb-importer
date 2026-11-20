import Generic from "./Generic";

/**
 * Strixhaven Mascot. DDB's two actions (Teleport, with its once per Long Rest use and the spell
 * slot forward the text parser adds, and Familiar Reaction) carry the feat's activities, so this
 * extends Generic to keep that build. Familiar Reaction is not an action of its own: it replaces
 * one of your attacks when you take the Attack action. The mascot forms are a summon on the Find
 * Familiar spell this feat grants (spell/FindFamiliar.ts).
 */
export default class StrixhavenMascot extends Generic {

  override get activity(): IDDBActivityData | null {
    if (this.name !== "Strixhaven Mascot (Familiar Reaction)") return null;
    return {
      name: "Strixhaven Mascot (Familiar Reaction)",
      activationType: "special",
      activationCondition: "You take the Attack action and forgo one attack; your mascot familiar makes one attack with its reaction",
    };
  }

}
