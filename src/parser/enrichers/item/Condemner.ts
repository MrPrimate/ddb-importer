import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, dropOwnUseCastFallbacks, fillUnstagedMagicalBonus, finishOwnUseCasts, ownUseCastFallbacks, ownUseCasts, weaponRange } from "./_ItemActivities";

/**
 * Condemner, a Vestige of Divergence (Tal'Dorei Campaign Setting Reborn; Dormant, Awakened, Exalted,
 * the unsuffixed record carrying the exalted text): a heavy crossbow with a +1, +2 or +3 bonus and
 * an extra 1d4, 1d6 or 1d8 poison (DDB's). On a hit, in place of the damage, it casts fog cloud or
 * silence centered on the target's space; awakened adds hold person (DC 15, 17 exalted), exalted
 * blight (DC 17), each at the crossbow's range. Each effect has its own use, back after a short or
 * long rest; DDB gave the item one use shared between them, and a "Cast" utility per spell stands in
 * when the spell is not in the compendium. The unsuffixed record gets the exalted +3 and 1d8 poison
 * DDB left off.
 */
export default class Condemner extends DDBEnricherData {

  get stage(): number {
    return artifactStage(this.ddbParser?.originalName ?? this.name);
  }

  get casts(): Parameters<typeof ownUseCasts>[1] {
    const onHit = "You hit with an attack using Condemner: in place of dealing damage";
    // the trigger is the crossbow's hit, which can be farther than the spell's own range
    const range = weaponRange(this);
    const centered = { type: "special" as const, value: null, condition: `${onHit}, centered on the target's space` };
    const targeted = { type: "special" as const, value: null, condition: `${onHit}, targeting that creature` };
    return [
      { spell: "Fog Cloud", period: "sr" as const, activation: centered, range },
      { spell: "Silence", period: "sr" as const, activation: centered, range },
      ...(this.stage >= 1 ? [{ spell: "Hold Person", period: "sr" as const, dc: this.stage >= 2 ? 17 : 15, activation: targeted, range }] : []),
      ...(this.stage >= 2 ? [{ spell: "Blight", period: "sr" as const, dc: 17, activation: targeted, range }] : []),
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [...ownUseCastFallbacks(this.casts), ...ownUseCasts(this, this.casts)];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, this.casts);
    dropOwnUseCastFallbacks(this, this.casts);
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      func: ({ enricher }) => {
        fillUnstagedMagicalBonus(enricher, 3);
        if (artifactStage(enricher.ddbParser?.originalName ?? enricher.name) < 2) return;
        // DDB's unsuffixed record has no damage modifier, so its attack lacks the exalted 1d8 poison
        for (const activity of Object.values((enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
          if (activity.type !== "attack") continue;
          const parts = (foundry.utils.getProperty(activity, "damage.parts") ?? []) as I5eDamagePart[];
          if (parts.some((part) => part.types?.includes("poison"))) continue;
          foundry.utils.setProperty(activity, "damage.parts", [...parts, DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "poison" })]);
        }
      },
    };
  }

}
