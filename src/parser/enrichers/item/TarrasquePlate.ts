import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Tarrasque Plate (The Griffon's Saddlebag: Book Two), +1 plate (DDB's armor bonus). While you wear
 * it you have resistance to damage from spells (a custom damage resistance, as dnd5e has no spell
 * damage type). When a magic missile, a line spell or a spell needing a ranged attack roll targets
 * you, a d6 roll of 6 leaves you unaffected and turns the spell back on its caster (Reflect Spell).
 */
export default class TarrasquePlate extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Reflect Spell", {
        activationType: "special",
        condition: "You're targeted by a magic missile spell, a line spell or a spell that requires a ranged attack roll: on a 6 you are unaffected and the spell is reflected back at the caster as though it originated from you",
        roll: activityRoll({ formula: "1d6", name: "Reflect Spell" }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Tarrasque Plate: Spell Resistance",
      changes: [DDBEnricherData.ChangeHelper.unsignedAddChange(";Damage dealt by spells", 20, "system.traits.dr.custom")],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Resistance to damage from spells while you wear the armor.",
      },
    }];
  }

}
