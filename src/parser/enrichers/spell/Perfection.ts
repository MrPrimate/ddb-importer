import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "A creature you can see" }, template: {} };

/**
 * DDB rolled Empyreus' 4d6 Force as the cast. Cast offers one effect per Arch Seraph's blessing, picked
 * on the card (midi asks for one); each also carries the spell's own benefit, ability scores below 18
 * becoming 18, since midi applies only the effect picked. The blessings' rolls are
 * slot-free: Empyreus Strike, Miklas Healing at the start of each turn and Morael's Temporary Hit
 * Points. Ending Poisoned, suppressing curses, restoring the Hit Point maximum and the blessings'
 * Reactions are by hand.
 */
export default class Perfection extends DDBEnricherData {

  static BLESSINGS: { name: string; description: string; changes?: IActiveEffectChangeData[] }[] = [
    {
      name: "Aphaelon",
      description: "You are Immune to the Charmed condition. When you fail a saving throw, you can take a Reaction to reroll it and must use the new roll.",
      changes: [DDBEnricherData.ChangeHelper.conditionImmunityChange("charmed")],
    },
    {
      name: "Empyreus",
      description: "You are Immune to the Frightened condition, and deal an extra 4d6 Force damage to the first target you hit on each of your turns.",
      changes: [DDBEnricherData.ChangeHelper.conditionImmunityChange("frightened")],
    },
    {
      name: "Miklas",
      description: "You are Immune to Poison damage and the Poisoned condition, and regain 4d6 Hit Points at the start of each of your turns.",
      changes: [
        DDBEnricherData.ChangeHelper.damageImmunityChange("poison"),
        DDBEnricherData.ChangeHelper.conditionImmunityChange("poisoned"),
      ],
    },
    {
      name: "Morael",
      description: "You gain 30 Temporary Hit Points. When an ally within 60 feet of you takes damage, you can take a Reaction to take the damage instead.",
    },
    {
      name: "Solyma",
      description: "You are Immune to Thunder damage. When a creature you can see damages you, you can take a Reaction to deal that much Fire damage to it.",
      changes: [DDBEnricherData.ChangeHelper.damageImmunityChange("thunder")],
    },
    {
      name: "Zabriel",
      description: "You have Truesight with a range of 60 feet. At the end of your turn, you can give Heroic Inspiration to an ally that doesn't have it.",
      changes: [DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.senses.ranges.truesight")],
    },
  ];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: TARGET,
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Empyreus Strike",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Empyreus' blessing: the first target the blessed creature hits on its turn",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "force", scalingMode: "none", scalingNumber: null })],
        },
        // extra damage on a hit, so it doubles on a Critical Hit
        overrides: { allowCritical: true, data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Miklas Healing",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Miklas' blessing: the start of each of the blessed creature's turns",
        }),
        target: TARGET,
        build: {
          noeffect: true,
          generateDamage: false,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "healing", scalingMode: "none", scalingNumber: null }),
        },
        overrides: { data: { sort: 3 } },
      }),
      slotFreeActivity({
        name: "Morael Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({ type: "special", value: 1, condition: "Morael's blessing, when it is given" }),
        target: TARGET,
        build: {
          noeffect: true,
          generateDamage: false,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "30", type: "temphp", scalingMode: "none", scalingNumber: null }),
        },
        overrides: { data: { sort: 4 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const scores = ["str", "dex", "con", "int", "wis", "cha"].map((ability) =>
      DDBEnricherData.ChangeHelper.upgradeChange("18", 3, `system.abilities.${ability}.value`),
    );
    return Perfection.BLESSINGS.map((blessing): IDDBEffectHint => ({
      name: `Blessing of ${blessing.name}`,
      activityMatch: "Cast",
      options: {
        description: `You are remade in the image of the Arch Seraphs: your Poisoned condition ends, curses on you are suppressed, you are restored to your Hit Point maximum, and your ability scores below 18 become 18. ${blessing.description}`,
      },
      changes: [...scores, ...(blessing.changes ?? [])],
    }));
  }

}
