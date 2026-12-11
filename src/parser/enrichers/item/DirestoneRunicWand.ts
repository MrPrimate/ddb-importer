import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityActivation, activityDuration, activitySave, feetRange, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Direstone Runic Wand (The Griffon's Saddlebag: Book Two): 7 charges, regaining 1d6 + 1 at dawn.
 * An action traces a rune (spell save DC 15): Algiz (3 charges) grants a creature within 10 feet
 * fire resistance for 1 hour, and the others cast arcane lock, shatter, burning hands, heat metal
 * and stone shape (DDB's casts and costs). Illusory script takes 1 minute and writes only on stone or
 * metal. Spending the last charge rolls a d20: on a 1 the wand crumbles, and a wielder who isn't a
 * dwarf makes a DC 20 Constitution save or is Petrified until greater restoration frees them.
 */
export default class DirestoneRunicWand extends DDBEnricherData {

  static CRUMBLE = "Wand Crumbles";
  static ALGIZ = "Algiz: Fire Resistance";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: DirestoneRunicWand.CRUMBLE,
      activationType: "special",
      activationCondition: "When you expend the wand's last charge, roll a d20: on a 1 the wand crumbles into stone dust and, if you aren't a dwarf, you make this save",
      overrideActivation: true,
      noConsumeTargets: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        save: activitySave({ ability: ["con"], dc: "20" }),
        duration: specialDuration("Until freed by greater restoration or similar magic"),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(DirestoneRunicWand.ALGIZ, {
        activationType: "action",
        charges: "3",
        condition: "Trace the Algiz rune in the air",
        range: feetRange("10"),
        targetCreature: true,
        duration: activityDuration({ units: "hour", value: "1" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Direstone Runic Wand: Petrified",
        activityMatch: DirestoneRunicWand.CRUMBLE,
        statuses: ["Petrified"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "You are Petrified until freed by the greater restoration spell or similar magic.",
        },
      },
      {
        name: "Direstone Runic Wand: Algiz",
        activityMatch: DirestoneRunicWand.ALGIZ,
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("fire")],
        options: { transfer: false, durationSeconds: 3600, description: "Resistance to fire damage." },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Arcane Lock": {
        dc: 15,
        activation: actionActivation("Locking a second object with the wand ends the spell on the first"),
      },
      "Shatter": { dc: 15 },
      "Burning Hands": { dc: 15 },
      "Heat Metal": { dc: 15 },
      "Stone Shape": {
        dc: 15,
        activation: actionActivation("This version can shape stone or natural metal, such as iron or silver"),
      },
      "Illusory Script": {
        dc: 15,
        activation: activityActivation({ type: "minute", value: 1, condition: "Only on a stone or metal surface" }),
      },
    });
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1d6 + 1" }]);
  }

}
