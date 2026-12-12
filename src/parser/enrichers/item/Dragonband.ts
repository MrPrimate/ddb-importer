import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activitySave, damagePatch, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Dragonband (The Griffon's Saddlebag: Book Two): an action and the command word shatter the band,
 * destroying it: each other creature within 20 feet makes a DC 15 Dexterity save, taking 10d6 damage
 * of the band's metal (brass or gold fire, bronze lightning, copper acid, silver cold) on a failure
 * or half on a success. The damage roll offers the four types.
 */
export default class Dragonband extends DDBEnricherData {

  // a trinket consumable, so dnd5e deletes the item when its one use is spent
  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "consumable",
      parsingType: "consumable",
      systemType: { value: "trinket" },
    };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Shatter the Band",
      activationType: "action",
      activationCondition: "Speak the command word: the band unravels and shatters, destroying it. The damage type follows its metal: brass or gold fire, bronze lightning, copper acid, silver cold",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      rangeSelf: true,
      data: {
        save: activitySave({ ability: ["dex"], dc: "15" }),
        damage: damagePatch({
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 10, denomination: 6, types: ["fire", "lightning", "acid", "cold"] })],
        }),
        duration: instantDuration(),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature other than you",
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "20", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    const uses = itemUses(this, "1");
    return { ...uses, uses: { ...uses.uses, autoDestroy: true } };
  }

}
