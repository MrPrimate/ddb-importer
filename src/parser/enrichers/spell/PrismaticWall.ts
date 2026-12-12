import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch, activitySave, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class PrismaticWall extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Place Wall",
      data: {
        target: targetPatch({
          template: templatePatch({ type: "wall", size: "90", width: "1/12", height: "30", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Create Globe",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateDamage: false,
          generateConsumption: true,
          generateSave: false,
          generateTarget: true,
          targetOverride: targetPatch({
            override: true,
            template: templatePatch({
              contiguous: false,
              type: "radius",
              size: "15",
              units: "ft",
            }),
          }),
        },
      },
      slotFreeActivity({
        name: "Blinding Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activationPatch({ type: "special", condition: "Within 20ft" }),
        target: targetPatch({
          type: "creature",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateDamage: false,
          generateSave: true,
        },
      }),
      slotFreeActivity({
        name: "Damage Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activationPatch({ type: "special", condition: "Moving through" }),
        target: targetPatch({
          type: "creature",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateDamage: true,
          generateSave: true,
          // DDB's save on the spell is the Constitution blinding save; each layer is a Dexterity save
          saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
          damageParts: [DDBEnricherData.basicDamagePart({ number: this.is2024 ? 12 : 10, denomination: 6, types: ["fire", "acid", "lightning", "poison", "cold"] })],
        },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        "system.target": {
          template: {
            contiguous: false,
            type: "",
            size: "",
            width: "",
            units: "",
          },
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blinded",
        statuses: ["Blinded"],
        options: {
          durationSeconds: 60,
        },
        activityMatch: "Blinding Save",
      },
      {
        name: "Restrained",
        statuses: ["Restrained"],
        options: {
          durationSeconds: 6,
          description: "Save at the end of each turn, 3 failures results in &Reference[Petrified]",
        },
        activityMatch: "Damage Save",
      },
      {
        name: "Petrified",
        statuses: ["Petrified"],
        activityMatch: "Damage Save",
      },
      {
        name: "Blinded",
        statuses: ["Blinded"],
        options: {
          durationSeconds: 60,
        },
        activityMatch: "Damage Save",
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
