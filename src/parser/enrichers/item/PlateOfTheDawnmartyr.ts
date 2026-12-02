import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, fillUnstagedMagicalBonus, itemActivity, itemUses } from "./_ItemActivities";

/**
 * Plate of the Dawnmartyr, a Vestige of Divergence (Tal'Dorei Campaign Setting Reborn; Dormant,
 * Awakened, Exalted, the unsuffixed record carrying the exalted text): plate with a +1, +2 or +3 AC
 * bonus (DDB's). Rebuke: as a reaction when a creature within 5 feet hits you with a melee attack,
 * 1d6 fire, 2d6 from awakened, and from exalted fire or radiant (the damage's choice of type).
 * Awakened: resistance to fire and immunity to Frightened (DDB's). Exalted: once per long rest when
 * you drop to 0 hit points, regain 1 hit point and stand, and each enemy within 10 feet takes 2d6
 * fire or radiant (the item's use, kept spent across a re-import; DDB's parse spent it on Rebuke).
 * The burst is free, as it is part of the same use (its condition says so). The unsuffixed record
 * gets the exalted +3 DDB left off.
 */
export default class PlateOfTheDawnmartyr extends DDBEnricherData {

  get stage(): number {
    return artifactStage(this.ddbParser?.originalName ?? this.name);
  }

  get types(): string[] {
    return this.stage >= 2 ? ["fire", "radiant"] : ["fire"];
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Rebuke",
      activationType: "reaction",
      activationCondition: "A creature within 5 feet of you hits you with a melee attack",
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: {
          parts: [DDBEnricherData.basicDamagePart({ number: this.stage >= 1 ? 2 : 1, denomination: 6, types: this.types })],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stage < 2) return [];
    const condition = "You are reduced to 0 hit points: a blast of healing flame surrounds you";
    const inst = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
    return [
      itemActivity("Healing Flame", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        data: {
          healing: DDBEnricherData.basicDamagePart({ customFormula: "1", type: "healing" }),
          duration: inst,
        },
      }, {
        activationOverride: { type: "special", value: null, condition: `${condition}: you regain 1 hit point and are lifted to your feet` },
      }),
      itemActivity("Healing Flame Burst", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        noTemplate: false,
        data: {
          damage: { parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["fire", "radiant"] })] },
          duration: inst,
        },
      }, {
        activationOverride: { type: "special", value: null, condition: `${condition}: each enemy within 10 feet takes the damage (fire or radiant, your choice); only with a Healing Flame use` },
        targetOverride: {
          override: true,
          affects: { count: "", type: "enemy", choice: false },
          template: { type: "radius", size: "10", units: "ft" },
        } as IDDBActivityBuild["targetOverride"],
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...(this.stage >= 2 ? itemUses(this, "1", [{ period: "lr", type: "recoverAll", formula: "" }]) : {}),
      func: ({ enricher }) => fillUnstagedMagicalBonus(enricher, 3),
    };
  }

}
