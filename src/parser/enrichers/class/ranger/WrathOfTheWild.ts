import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, activitySave, durationPatch, rangePatch, selfEnchant, targetPatch, templatePatch, visibilityPatch } from "../../data/ActivityShapes";

export default class WrathOfTheWild extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return  {
      name: "Take Ghastly Form",
      useActivitySnippet: true,
      targetType: "self",
      rangeSelf: true,
      activationType: "bonus",
      noTemplate: true,
      data: {
        enchant: selfEnchant(),
        visibility: visibilityPatch({ identifier: this.classIdentifier("Ranger") }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Unnerving Aura",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateRange: false,
          generateTarget: true,
          generateActivation: true,
          generateConsumption: false,
          // a Wisdom save against the ranger's spell save DC
          saveOverride: activitySave({
            ability: ["wis"],
            calculation: "spellcasting",
          }),
          activationOverride: activityActivation({
            type: "turnStart",
            condition: "When you transform or start your turn while transformed",
          }),
        },
        overrides: {
          id: "ddbUnnervingAura",
          useActivitySnippet: true,
          data: {
            target: targetPatch({
              type: "creature",
              template: templatePatch({ contiguous: false, type: "radius", size: "10", units: "ft" }),
              prompt: false,
            }),
            range: rangePatch({ units: "self" }),
            duration: durationPatch({ units: "inst" }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ancient Armor",
        // a rider stays inert on the feature until the enchantment copies it, and the copy must
        // transfer to reach the actor
        options: { transfer: true },
        changes: [
          DDBEnricherData.ChangeHelper.addChange(`@scale.${this.subclassIdentifier("Hollow Warden")}.wrath-of-the-wild`, 20, "system.attributes.ac.bonus"),
        ],
        data: {
          _id: "AncientArmor0011",
        },
      },
      {
        name: "Unnerving Aura: Frightened",
        activityMatch: "Unnerving Aura",
        statuses: ["Frightened"],
        // applied to failed targets by the aura's save, so unlike Ancient Armor it is no rider
        options: { expiry: "sourceStart" },
      },
      {
        name: "Ghastly Form",
        activityMatch: "Take Ghastly Form",
        options: {
          // the transformation runs "for 1 minute or until you have the Incapacitated
          // condition, die, or end it" - a counted duration, NOT a turn anchor. The feature's
          // only "next turn" clause belongs to the Unnerving Aura frightened rider, and a
          // pseudo expiry here would null durationSeconds and drop the form after one turn.
          expiry: "turnStart",
          durationSeconds: 60,
        },
        data: {
          flags: {
            ddbimporter: {
              activityRiders: ["ddbUnnervingAura"],
              effectRiders: ["AncientArmor0011"],
            },
          },
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("{} (Active)", 10, "name"),
          DDBEnricherData.ChangeHelper.overrideChange("spec", 10, "activities[enchant].activation.type"),
          DDBEnricherData.ChangeHelper.overrideChange("end of duration", 10, "activities[enchant].activation.condition"),
          DDBEnricherData.ChangeHelper.overrideChange("End Ghastly Form", 10, "activities[enchant].name"),
          DDBEnricherData.ChangeHelper.overrideChange("[]", 10, "activities[enchant].consumption.targets"),
        ],
        type: "enchant",
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ignoredConsumptionActivities: ["Unnerving Aura"],
    };
  }

}
