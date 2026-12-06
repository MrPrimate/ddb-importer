import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Shaarat'doovol, the Blade of Truth (Exploring Eberron), a +3 longsword. DDB's magic bonus stands.
 * DDB's transfer effect of Unyielding Duty's benefits (90-foot truesight, Charmed and Frightened
 * immunity, psychic Resistance) is renamed and disabled, as the sword grants them at its discretion
 * while you wield it and have its favor. DDB's "Restriction: to Aberrations" attack, the hit with the
 * extra 2d10 radiant against an Aberration, is renamed Against Aberrations.
 */
export default class ShaaratdoovolTheBladeOfTruth extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    const activities = (this.data as { system?: { activities?: Record<string, I5eActivity> } }).system?.activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.name === "Restriction: to Aberrations") activity.name = "Against Aberrations";
    }
    const effects = (this.data as { effects?: { transfer?: boolean; disabled?: boolean; name?: string; description?: string }[] }).effects ?? [];
    for (const effect of effects.filter((candidate) => candidate.transfer)) {
      effect.name = "Unyielding Duty";
      effect.disabled = true;
      effect.description = "Enable while you wield the sword and it grants you its favor: truesight 90 feet, immunity to the Charmed and Frightened conditions, and Resistance to Psychic damage.";
    }
  }

}
