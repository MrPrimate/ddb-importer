import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Dragonbreath Ammunition (The Griffon's Saddlebag: Book Two): when you take the Attack action and
 * make a ranged weapon attack, you can instead fire it at a point within range, where it explodes
 * (destroying it) into a breath of its metal: brass a 60-foot line of fire, bronze a 90-foot line of
 * lightning, copper a 60-foot line of acid, gold a 60-foot cone of fire and silver a 60-foot cone of
 * cold, each 4d8 with a DC 15 Dexterity save for half. One save per metal, each spending one of the
 * stack.
 */
export default class DragonbreathAmmunition extends DDBEnricherData {

  static METALS: { metal: string; type: string; shape: "line" | "cone"; size: string }[] = [
    { metal: "Brass", type: "fire", shape: "line", size: "60" },
    { metal: "Bronze", type: "lightning", shape: "line", size: "90" },
    { metal: "Copper", type: "acid", shape: "line", size: "60" },
    { metal: "Gold", type: "fire", shape: "cone", size: "60" },
    { metal: "Silver", type: "cold", shape: "cone", size: "60" },
  ];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return DragonbreathAmmunition.METALS.map(({ metal, type, shape, size }) => itemActivity(`${metal} Breath`, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      noConsumeTargets: false,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: false,
      data: {
        save: { ability: ["dex"], dc: { calculation: "", formula: "15" } },
        damage: {
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, types: [type] })],
        },
        duration: instantDuration(),
      },
    }, {
      activationOverride: {
        type: "special",
        value: null,
        condition: `When you take the Attack action and make a ranged weapon attack, fire the ${metal.toLowerCase()} ammunition at a point you can see within range instead: it explodes, destroying it, into a ${size}-foot ${shape === "line" ? "5-foot-wide line" : "cone"} in the direction it was fired`,
      },
      rangeOverride: { override: true, value: null, units: "spec", special: "A point within the weapon's range" },
      targetOverride: {
        override: true,
        affects: { count: "", type: "creature", choice: false },
        template: shape === "line"
          ? { type: "line", size, width: "5", units: "ft", count: "", contiguous: false }
          : { type: "cone", size, units: "ft", count: "", contiguous: false },
      } as IDDBActivityBuild["targetOverride"],
    }));
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
