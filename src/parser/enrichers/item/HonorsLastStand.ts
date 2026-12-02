import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, fillUnstagedMagicalBonus, itemFeature } from "./_ItemActivities";

/**
 * Honor's Last Stand, a Vestige of Divergence (Tal'Dorei Campaign Setting Reborn; Dormant, Awakened,
 * Exalted, the unsuffixed record carrying the exalted text): a shield with a +1, +2 or +3 bonus to
 * AC (DDB's) and immunity to Prone (DDB's). Awakened: a shove you win while holding it deals 2d6
 * force (the parsed damage, retimed to the shove), and a creature within 5 feet that misses you can
 * be shoved as a reaction. Exalted: the shove can push 15 feet, and a bonus action gives an ally
 * within 5 feet +3 AC until the start of your next turn or until it is no longer within 5 feet. The
 * unsuffixed record gets the exalted +3 DDB left off.
 */
export default class HonorsLastStand extends DDBEnricherData {

  static PROTECT = "Protect Ally";

  get stage(): number {
    return artifactStage(this.ddbParser?.originalName ?? this.name);
  }

  override get activity(): IDDBActivityData {
    if (this.stage < 1) return {};
    return {
      name: "Shield Slam",
      activationType: "special",
      activationCondition: `You successfully shove a creature while holding the shield${this.stage >= 2 ? "; you can push it up to 15 feet away" : ""}`,
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stage < 1) return [];
    return [
      itemFeature("Reactive Shove", {
        activationType: "reaction",
        condition: "A creature within 5 feet of you misses you with an attack: attempt to shove it",
        range: { value: "5", units: "ft" },
        targetCreature: true,
      }),
      ...(this.stage >= 2
        ? [itemFeature(HonorsLastStand.PROTECT, {
          activationType: "bonus",
          condition: "An ally within 5 feet of you; it ends early if the ally is no longer within 5 feet",
          range: { value: "5", units: "ft" },
          targetCreature: true,
          duration: { value: "", units: "spec", special: "Until the start of your next turn" },
          effects: true,
        })]
        : []),
    ];
  }

  override get override(): IDDBOverrideData {
    return { func: ({ enricher }) => fillUnstagedMagicalBonus(enricher, 3) };
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stage < 2) return [];
    return [{
      name: "Honor's Last Stand: Protected",
      activityMatch: HonorsLastStand.PROTECT,
      changes: [DDBEnricherData.ChangeHelper.addChange("3", 20, "system.attributes.ac.bonus")],
      options: { transfer: false, expiry: "sourceStart", description: "+3 bonus to AC while within 5 feet of the shield's bearer, until the start of their next turn." },
    }];
  }

}
