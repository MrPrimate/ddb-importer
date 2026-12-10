import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Arborguard Shield (The Griffon's Saddlebag: Book Two): +1 AC on top of the shield's (DDB's).
 * Once per dawn, the command word grows a wall of up to twelve trees within 120 feet (or a 25-foot
 * ring around you) for concentration up to 1 minute: a creature in its path is pushed aside and makes
 * a DC 16 Dexterity save, taking 8d6 bludgeoning or piercing (your choice), half on a success. The
 * parse summed both damage types into 16d6.
 */
export default class ArborguardShield extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Wall of Trees",
      activationCondition: "Speak the command word: up to twelve contiguous trees (5 feet across, 20 feet tall) on a solid surface, or a 25-foot ring centered on you",
      overrideActivation: true,
      addItemConsume: true,
      data: {
        range: { value: "120", units: "ft", special: "", override: true },
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "12", contiguous: true, type: "cube", size: "5", width: "", height: "", units: "ft" },
        },
        duration: activityDuration({ units: "minute", value: "1", concentration: true }),
        damage: {
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 6, types: ["bludgeoning", "piercing"] })],
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
