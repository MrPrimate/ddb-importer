import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Mighty Servant of Leuk-o (Tasha's Cauldron of Everything), the artifact construct (the official
 * module has it as an actor). Ghost in the Machine: when the servant loses half its hit points or
 * more, each attuned creature makes a DC 20 Wisdom save or is Charmed for 24 hours. Self-Destruct:
 * a 100 foot sphere centered on the servant, DC 25 Dexterity, 25d6 each of force, lightning and
 * thunder, half on a success. The parser gave both saves the Charmed effect and none half damage.
 */
export default class MightyServantOfLeuko extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Ghost in the Machine",
      activationType: "special",
      activationCondition: "When the servant loses half of its hit points or more: each creature attuned to it; a charmed creature goes on a destructive spree",
      noConsumeTargets: true,
      targetType: "creature",
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: "Each creature attuned to the servant", override: true },
        target: {
          override: true,
          affects: { type: "creature", count: "2", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "" },
        },
        save: { ability: ["wis"], dc: { calculation: "", formula: "20" } },
        duration: activityDuration({ units: "hour", value: "24" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Self-Destruct", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], formula: "25" },
        activationType: "special",
        condition: "At the end of the third round of both attuned crew entering the code: objects and structures take triple damage, and creatures inside the servant are slain",
        template: { type: "sphere", size: "100" },
        range: { value: null, units: "self" },
        onSave: "half",
        damageParts: ["force", "lightning", "thunder"]
          .map((type) => DDBEnricherData.basicDamagePart({ number: 25, denomination: 6, types: [type] })),
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ghost in the Machine: Charmed",
        statuses: ["Charmed"],
        activityMatch: "Ghost in the Machine",
        options: { transfer: false },
      },
    ];
  }

}
