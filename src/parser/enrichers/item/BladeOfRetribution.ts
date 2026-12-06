import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Blade of Retribution (Monsters of Drakkenheim), every sword: rolling a 20 on the d20 for an attack
 * with it against a creature lets you cast Divine Smite as part of the same action without a spell
 * slot (DDB's free cast, given that trigger).
 */
export default class BladeOfRetribution extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.type !== "cast" || !(activity.name ?? "").startsWith("Divine Smite")) continue;
      activity.activation = {
        type: "special",
        value: null,
        condition: "You roll a 20 on the d20 for an attack roll with this weapon against a creature: cast it as part of the same action, without a spell slot",
        override: true,
      };
    }
  }

}
