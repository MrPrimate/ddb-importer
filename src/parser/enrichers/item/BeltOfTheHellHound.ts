import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Belt of the Hell Hound (The Griffon's Saddlebag: Book Two): a melee attack you make with Advantage
 * deals an extra 1d6 fire on a hit (its own damage roll; the parse folded it into the howl). Once
 * per dawn, an action exhales a 15-foot cone: DC 15 Dexterity, 6d6 fire, half on a success. The
 * curse (no removal, double food, the chance to immolate on death) is by hand.
 */
export default class BeltOfTheHellHound extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Hellish Howl",
      activationCondition: "Exhale a plume of flames; ignites flammable objects that aren't worn or carried",
      overrideActivation: true,
      addItemConsume: true,
      data: {
        damage: {
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, types: ["fire"] })],
        },
        duration: instantDuration(),
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "cone", size: "15", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Hellfire", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["fire"] })],
        condition: "When you hit a creature with a melee attack you made with Advantage",
        noeffect: true,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
