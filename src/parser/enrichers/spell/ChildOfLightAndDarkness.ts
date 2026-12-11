import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET } from "./_SlotFreeActivity";
import { activityActivation, activitySave, bonusActivation, durationPatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The cast and the slot-free roll at the end of each turn roll the d20 that picks the form (1-10
 * light, 11-20 darkness), and the matching form effect is applied from the card. Both forms carry
 * the nonmagical weapon immunity and the attackers' Disadvantage (midi/AC5e). Each form's once per
 * turn bonus action is a slot-free activity: a teleport within the shed light, or a Strength save
 * against being pushed or pulled up to 20 feet. The previous form's effect is removed by hand when
 * the roll changes form.
 */
export default class ChildOfLightAndDarkness extends DDBEnricherData {

  static FORM_ROLL = { prompt: false, visible: true, formula: "1d20", name: "Form (1-10 Light, 11-20 Darkness)" };

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
      overrideTarget: true,
      data: {
        roll: ChildOfLightAndDarkness.FORM_ROLL,
        midiProperties: { chooseEffects: true },
      },
    };
  }

  static slotFree(name: string, type: IDDBActivityType, build: IDDBActivityBuild, data: Partial<I5eActivity> = {}): IDDBAdditionalActivity {
    return {
      init: { name, type },
      build: {
        generateConsumption: false,
        noSpellslot: true,
        generateDuration: true,
        durationOverride: durationPatch({ units: "inst", concentration: false }),
        generateActivation: true,
        generateTarget: true,
        generateRange: true,
        ...build,
      },
      overrides: {
        noConsumeTargets: true,
        noSpellslot: true,
        data,
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ChildOfLightAndDarkness.slotFree("Form Roll", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationOverride: activityActivation({
          type: "special",
          value: 1,
          condition: "At the end of each of your turns",
        }),
        targetOverride: SELF_TARGET,
        rangeOverride: SELF_RANGE,
      }, { roll: ChildOfLightAndDarkness.FORM_ROLL, midiProperties: { chooseEffects: true } }),
      ChildOfLightAndDarkness.slotFree("Light Form: Teleport", DDBEnricherData.ACTIVITY_TYPES.TELEPORT, {
        noeffect: true,
        activationOverride: bonusActivation("Light form, once per turn: to a space you can see within your light"),
        targetOverride: targetPatch({ type: "self", count: "1", template: templatePatch(), override: true }),
        rangeOverride: rangePatch({ units: "ft", value: "120", special: "" }),
      }),
      ChildOfLightAndDarkness.slotFree("Darkness Form: Push or Pull", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        noeffect: true,
        generateSave: true,
        generateDamage: false,
        saveOverride: activitySave({ ability: ["str"], calculation: "spellcasting" }),
        activationOverride: bonusActivation("Darkness form, once per turn: on a failed save, pull or push up to 20 feet"),
        targetOverride: targetPatch({
          type: "creature",
          count: "3",
          choice: true,
          special: "Large or smaller",
          template: templatePatch(),
          override: true,
        }),
        rangeOverride: rangePatch({ units: "ft", value: "30", special: "" }),
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  static formChanges(): IActiveEffectChangeData[] {
    return [
      DDBEnricherData.ChangeHelper.damageImmunityChange("bludgeoning"),
      DDBEnricherData.ChangeHelper.damageImmunityChange("piercing"),
      DDBEnricherData.ChangeHelper.damageImmunityChange("slashing"),
      DDBEnricherData.ChangeHelper.unsignedAddChange("mgc", 20, "system.traits.di.bypasses"),
    ];
  }

  static formFlags(): Pick<IDDBEffectHint, "midiChanges" | "ac5eChanges"> {
    return {
      midiChanges: [
        DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all"),
      ],
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
      ],
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Light Form",
        activitiesMatch: ["Cast", "Form Roll"],
        options: {
          description: "Remove the Darkness Form effect when you take this form. Immunity to bludgeoning, piercing and slashing damage from nonmagical attacks, attack rolls against you have Disadvantage, Immunity to fire damage and Resistance to radiant damage. You shed Bright Light in a 60-foot radius and Dim Light for an additional 60 feet, and once per turn as a bonus action you can teleport to a space you can see within that light.",
        },
        changes: [
          ...ChildOfLightAndDarkness.formChanges(),
          DDBEnricherData.ChangeHelper.damageImmunityChange("fire"),
          DDBEnricherData.ChangeHelper.damageResistanceChange("radiant"),
        ],
        tokenChanges: [
          DDBEnricherData.ChangeHelper.tokenChange("token.light.bright", "upgrade", 60),
          DDBEnricherData.ChangeHelper.tokenChange("token.light.dim", "upgrade", 120),
        ],
        ...ChildOfLightAndDarkness.formFlags(),
      },
      {
        name: "Darkness Form",
        activitiesMatch: ["Cast", "Form Roll"],
        options: {
          description: "Remove the Light Form effect when you take this form. Immunity to bludgeoning, piercing and slashing damage from nonmagical attacks, attack rolls against you have Disadvantage, Immunity to cold damage and Resistance to necrotic damage. Once per turn as a bonus action, up to three Large or smaller creatures within 30 feet must succeed on a Strength saving throw or be pulled or pushed up to 20 feet.",
        },
        changes: [
          ...ChildOfLightAndDarkness.formChanges(),
          DDBEnricherData.ChangeHelper.damageImmunityChange("cold"),
          DDBEnricherData.ChangeHelper.damageResistanceChange("necrotic"),
        ],
        ...ChildOfLightAndDarkness.formFlags(),
      },
    ];
  }

}
