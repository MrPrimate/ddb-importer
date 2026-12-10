import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, instantDuration } from "../data/ActivityShapes";

/**
 * Wildfire Ammunition (The Griffon's Saddlebag: Book Two), the root and its arrow and bolt records:
 * fired, the piece vanishes into a pocket dimension for up to 3 rounds. A bonus action and the
 * command word (Detonate) make it reappear above a point within 120 feet of where it was fired and
 * explode in a 20-foot-radius, 40-foot-high cylinder: a DC 15 Dexterity save, 4d8 fire damage plus
 * 2d8 for each round it waited (consumption scaling with nothing to spend: the scaling step less one
 * is the rounds), half on a success. Left the full 3 rounds it explodes above a random point. The
 * piece is spent by the ranged attack that fires it, so detonating spends nothing.
 */
export default class WildfireAmmunition extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Detonate",
      activationType: "bonus",
      activationCondition: "Fire the piece from a bow or crossbow: it vanishes before it hits anything, so the attack spends it and deals no damage. On your turn, within 3 rounds of firing it: choose a point you can see within 120 feet of where you fired it. Set the scaling to 1 plus the rounds it waited in its pocket dimension (up to 3). After 3 rounds it explodes on its own above a random point within 120 feet. Use this once per piece fired, that explosion included",
      noConsumeTargets: true,
      addConsumptionScalingMax: "4",
      data: {
        range: activityRange({ units: "ft", value: "120", special: "From where you fired it" }),
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "cylinder", size: "20", width: "", height: "40", units: "ft" },
        },
        duration: instantDuration(),
        damage: {
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, type: "fire", scalingMode: "whole", scalingNumber: 2 }),
          ],
        },
      },
    };
  }

}
