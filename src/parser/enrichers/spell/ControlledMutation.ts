import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

interface IMutation {
  ability: string;
  name: string;
  attacks: "ability" | "spell" | null;
  boon: string;
  boonChanges: () => IActiveEffectChangeData[];
  boonAc5eChanges: () => IAC5eActiveEffectChangeData[];
  boonTokenChanges: () => IActiveEffectChangeData[];
}

/**
 * DDB sent a bare utility. The target gains one mutation for the duration: Advantage on that
 * ability's checks and saves, and on its attack rolls (Strength, Dexterity) or on spell attack
 * rolls (Intelligence, Wisdom, Charisma). Each mutation also comes as a "Contaminated" effect for a
 * target that takes the Contamination Level for the extra benefit (named so that no effect name
 * starts with another's). midi offers the effects as a
 * choice; without it, delete the ones not picked. The extra mutations from a higher slot are added
 * by hand.
 */
export default class ControlledMutation extends DDBEnricherData {

  static get MUTATIONS(): IMutation[] {
    return [
      {
        ability: "str",
        name: "Strength",
        attacks: "ability",
        boon: "Your melee weapon attacks deal an extra 2d6 Necrotic damage.",
        boonChanges: () => [
          DDBEnricherData.ChangeHelper.ruleBonusChange("damage", "2d6[necrotic]", {
            conditions: DDBEnricherData.ChangeHelper.MELEE_WEAPON_ATTACK_FILTER,
          }),
        ],
        boonAc5eChanges: () => [],
        boonTokenChanges: () => [],
      },
      {
        ability: "con",
        name: "Constitution",
        attacks: null,
        boon: "You have Resistance to Bludgeoning, Piercing and Slashing damage.",
        boonChanges: () => ["bludgeoning", "piercing", "slashing"].map((type) => DDBEnricherData.ChangeHelper.damageResistanceChange(type)),
        boonAc5eChanges: () => [],
        boonTokenChanges: () => [],
      },
      {
        ability: "dex",
        name: "Dexterity",
        attacks: "ability",
        boon: "Your attacks with ranged and Finesse weapons score a Critical Hit on a roll of 18-20.",
        boonChanges: () => [],
        boonAc5eChanges: () => [
          DDBEnricherData.ChangeHelper.ac5eChange("set=18; actionType.rwak || (actionType.mwak && itemProperties.fin)", 20, "flags.automated-conditions-5e.attack.criticalThreshold"),
        ],
        boonTokenChanges: () => [],
      },
      {
        ability: "int",
        name: "Intelligence",
        attacks: "spell",
        boon: "Taking damage can't break your Concentration on a spell you cast.",
        boonChanges: () => [],
        boonAc5eChanges: () => [],
        boonTokenChanges: () => [],
      },
      {
        ability: "wis",
        name: "Wisdom",
        attacks: "spell",
        boon: "You have Blindsight with a range of 60 feet and can't be surprised while conscious.",
        boonChanges: () => [
          DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.senses.ranges.blindsight"),
        ],
        boonAc5eChanges: () => [],
        boonTokenChanges: () => DDBEnricherData.ChangeHelper.detectionModeChanges("blindsight", 60),
      },
      {
        ability: "cha",
        name: "Charisma",
        attacks: "spell",
        boon: "When you make a Charisma (Persuasion) or Charisma (Deception) check, you can treat a d20 roll of 9 or lower as a 10.",
        boonChanges: () => [
          DDBEnricherData.ChangeHelper.upgradeChange("10", 20, "system.skills.per.roll.min"),
          DDBEnricherData.ChangeHelper.upgradeChange("10", 20, "system.skills.dec.roll.min"),
        ],
        boonAc5eChanges: () => [],
        boonTokenChanges: () => [],
      },
    ];
  }

  static baseChanges(mutation: IMutation): IActiveEffectChangeData[] {
    const changes = [
      DDBEnricherData.ChangeHelper.advantageAbilityCheckChange(mutation.ability),
      DDBEnricherData.ChangeHelper.advantageAbilitySaveChange(mutation.ability),
    ];
    if (mutation.attacks === "ability") {
      changes.push(DDBEnricherData.ChangeHelper.advantageAbilityAttackChange(mutation.ability));
    } else if (mutation.attacks === "spell") {
      changes.push(DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack", {
        conditions: [DDBEnricherData.ChangeHelper.SPELL_ATTACK_FILTER],
      }));
    }
    return changes;
  }

  static baseDescription(mutation: IMutation): string {
    const attacks = mutation.attacks === "ability"
      ? `${mutation.name} attack rolls, ability checks and saving throws`
      : mutation.attacks === "spell"
        ? `${mutation.name} ability checks and saving throws, and on spell attack rolls`
        : `${mutation.name} checks and saving throws`;
    return `You have Advantage on ${attacks}.`;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          override: true,
        }),
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return ControlledMutation.MUTATIONS.flatMap((mutation): IDDBEffectHint[] => [
      {
        name: `Controlled Mutation: ${mutation.name}`,
        activityMatch: "Cast",
        options: {
          description: ControlledMutation.baseDescription(mutation),
        },
        changes: ControlledMutation.baseChanges(mutation),
      },
      {
        name: `Controlled Mutation: Contaminated ${mutation.name}`,
        activityMatch: "Cast",
        options: {
          description: `${ControlledMutation.baseDescription(mutation)} You gained a Contamination Level for the mutation's full power: ${mutation.boon}`,
        },
        changes: [
          ...ControlledMutation.baseChanges(mutation),
          ...mutation.boonChanges(),
        ],
        ac5eChanges: mutation.boonAc5eChanges(),
        tokenChanges: mutation.boonTokenChanges(),
      },
    ]);
  }

}
