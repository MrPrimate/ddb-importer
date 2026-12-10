import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Catapult Munition (Strixhaven: A Curriculum of Chaos): thrown 30 feet, it explodes in a 15-foot
 * sphere, 10d6 fire (DC 14 Dexterity, half on a save); unattended objects in the area take the 10d6
 * too. The parse made that second 10d6 a second part of the creatures' damage, now once.
 */
export default class CatapultMunition extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      activationCondition: "Unattended objects in the area take the same fire damage",
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "sphere", size: "15", width: "", height: "", units: "ft" },
        },
        duration: instantDuration(),
        damage: {
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 10, denomination: 6, types: ["fire"] })],
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    // the explosion is instantaneous: nothing for a tracking effect to follow
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
