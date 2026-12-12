import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityRoll, feetRange, selfRange, selfTarget, specialActivation, specialRange } from "../../data/ActivityShapes";

/**
 * Chaos Mutations: at the start of each of its turns the rift swine rolls a d6 (or picks) for a
 * mutation lasting until the start of its next turn. The turn-start roll applies the chosen
 * mutation's effect (Extra Eyes, Extra Hooves, or one Toughened Hide resistance; midi-qol prompts
 * with chooseEffects); Second Heart's temporary hit points and the two acid mutations are rolls of
 * their own. Which d6 result gives which mutation, and not provoking opportunity attacks with Extra
 * Hooves, are by hand.
 */
export default class ChaosMutations extends _MonsterFeatureSupport {

  static LABELS = ["Acid Boils", "Acid Saliva", "Extra Eyes", "Extra Hooves", "Second Heart", "Toughened Hide"];

  option(label: string): string {
    return this.optionText(label, ChaosMutations.LABELS) ?? "";
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Mutation",
      activationType: "turnStart",
      noTemplate: true,
      data: {
        roll: activityRoll({ formula: "1d6", name: "Mutation" }),
        range: selfRange(),
        target: selfTarget(),
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [];
    const heart = (/(\d+d\d+) temporary (?:hp|hit points)\b/i).exec(this.option("Second Heart"));
    if (heart) {
      activities.push(this.extra("Second Heart", "ddbChaosSecHeart", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        generateHealing: true,
        healingPart: this.damage(heart[1], "temphp"),
        activationOverride: specialActivation("Second Heart mutation: any of these temporary hit points left at the start of the rift swine's next turn are lost"),
        targetOverride: selfTarget(),
        rangeOverride: selfRange(),
      }));
    }
    const acid = [
      {
        label: "Acid Boils", id: "ddbChaosAcidBoil", range: feetRange(5), critical: false,
        trigger: "Acid Boils mutation: the next creature that hits the rift swine with a melee attack while within 5 feet of it",
      },
      {
        label: "Acid Saliva", id: "ddbChaosAcidSali", range: specialRange("The creature the melee attack hits"), critical: true,
        trigger: "Acid Saliva mutation: the rift swine's next melee attack that hits a creature",
      },
    ];
    // Acid Saliva rides a melee hit, so its die doubles on a critical hit like the hit's own
    for (const { label, id, range, critical, trigger } of acid) {
      const parts = this.damageTokens(this.option(label)).map((token) => token.part);
      if (parts.length === 0) continue;
      activities.push(this.extra(label, id, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        generateDamage: true,
        damageParts: parts,
        activationOverride: specialActivation(trigger),
        rangeOverride: range,
        allowCritical: critical,
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    const untilNextTurn = { expiry: "sourceStart" as const };
    const speed = (/\bspeed increases by (\d+) feet\b/i).exec(this.option("Extra Hooves"))?.[1];
    return [
      {
        name: "Chaos Mutations: Extra Eyes",
        activityMatch: "Mutation",
        options: { ...untilNextTurn, description: "Advantage on the next attack roll." },
        daeSpecialDurations: ["1Attack"],
        changes: [C.ruleAdvantageChange("attack")],
        ac5eChanges: [C.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.advantage")],
      },
      ...(speed
        ? [{
          name: "Chaos Mutations: Extra Hooves",
          activityMatch: "Mutation",
          options: { ...untilNextTurn, description: `Speed increases by ${speed} feet, and moving out of an enemy's reach doesn't provoke opportunity attacks.` },
          changes: [C.movementBonusChange(speed)],
        }]
        : []),
      ...["bludgeoning", "piercing", "slashing"].map((type) => ({
        name: `Chaos Mutations: Toughened Hide (${utils.capitalize(type)})`,
        activityMatch: "Mutation",
        options: untilNextTurn,
        changes: [C.damageResistanceChange(type)],
      })),
    ];
  }

}
