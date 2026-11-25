import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Two targets, four with a 9th-level slot. A failed save compels a target to attack the other, a
 * tracker with no condition (DDB applied Stunned, which is the caster's backlash). A target that
 * cannot see the other saves again at the end of its turn, and once every target has saved the
 * caster is Stunned until the end of their next turn: both are slot-free activities.
 */
export default class DoomOfFalseFriends extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          prompt: true,
          affects: { count: "2 + (2 * floor(@item.level / 9))", type: "creature", choice: false, special: "Can hear and see you" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Repeat Save", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          generateDamage: false,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateActivation: true,
          activationOverride: { type: "special", value: 1, condition: "At the end of each turn that a target cannot see the other target; success ends the compulsion" },
          saveOverride: { ability: ["cha"], dc: { calculation: "spellcasting", formula: "" } },
          generateTarget: true,
          targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} },
        },
        overrides: { noConsumeTargets: true, noSpellslot: true },
      },
      {
        init: { name: "Backlash", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateConsumption: false,
          noSpellslot: true,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateActivation: true,
          activationOverride: { type: "special", value: 1, condition: "Once all the spell's targets succeed on their saves" },
          generateTarget: true,
          targetOverride: { override: true, affects: { type: "self" }, template: {} },
          generateRange: true,
          rangeOverride: { override: true, units: "self" },
        },
        overrides: { noConsumeTargets: true, noSpellslot: true },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Doom of False Friends",
        activityMatch: "Cast",
        options: {
          expiry: null,
          description: "You must use your movement and action to move toward and attack the other target of the spell, and to find it if it moves out of range. At the end of each turn that you cannot see that target, you can repeat the saving throw, ending the compulsion on a success.",
        },
      },
      {
        name: "Doom of False Friends: Stunned",
        activityMatch: "Backlash",
        statuses: ["Stunned"],
        options: {
          expiry: "sourceEnd",
          description: "Stunned until the end of your next turn.",
        },
      },
    ];
  }

}
