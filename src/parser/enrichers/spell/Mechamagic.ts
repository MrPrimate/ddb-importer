import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * The touched item (one more per slot level above 4th) gains one property by its type, applied to
 * the creature wearing it, one effect per property (midi asks for one). Armour's temporary hit
 * points at the start of each of the wearer's turns are the slot-free Armour Temporary Hit Points
 * (DDB made the 1d4 the cast). The jump distance, hiding while lightly obscured, grappling checks,
 * breathing and the advantage on saves against being poisoned are text.
 */
export default class Mechamagic extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "@item.level - 3",
          choice: false,
          special: "The creature wearing each touched item",
          override: true,
        }),
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Armour Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of the armour wearer's turns",
        }),
        build: {
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "temphp", scalingMode: "none", scalingNumber: null }),
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const property = (name: string, description: string, changes: IActiveEffectChangeData[] = []): IDDBEffectHint => ({
      name: `Mechamagic: ${name}`,
      activityMatch: "Cast",
      options: { description: `${description} The caster can end the spell by touching the item, and it ends if they cast it again.` },
      changes,
    });
    const walk = "@attributes.movement.speeds.walk";
    return [
      property("Armour", "While wearing this armour you gain 1d4 temporary hit points at the start of each of your turns."),
      property("Belt", "While wearing this belt you have a flying speed of 30 feet.", [
        DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.movement.speeds.fly"),
      ]),
      property("Boots", "While wearing these boots your walking speed increases by 10 feet and your jump distance is tripled.", [
        DDBEnricherData.ChangeHelper.addChange("10", 20, "system.attributes.movement.speeds.walk"),
      ]),
      property("Cloak", "While wearing this cloak you have advantage on Stealth checks to hide and can hide while only lightly obscured.", [
        DDBEnricherData.ChangeHelper.advantageSkillChange("ste"),
      ]),
      property("Gloves", "While wearing these gloves you have a climbing speed equal to your walking speed, can climb difficult surfaces, including upside down on ceilings, without an ability check, and have advantage on ability checks related to grappling.", [
        DDBEnricherData.ChangeHelper.upgradeChange(walk, 5, "system.attributes.movement.speeds.climb"),
      ]),
      property("Headwear", "While wearing this headwear you don't need to breathe, have advantage on saving throws against being poisoned, and have resistance to poison damage.", [
        DDBEnricherData.ChangeHelper.damageResistanceChange("poison"),
      ]),
    ];
  }

}
