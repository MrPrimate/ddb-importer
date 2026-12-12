import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import StatusRider from "./StatusRider";
import { targetPatch } from "../../data/ActivityShapes";

/**
 * Throw keeps the StatusRider Prone. Two printings need more:
 * - "throws a creature Grappled by it to a space it can see within 30 feet of itself", with a save
 *   for "the creature thrown and each creature in the destination space" (Adam, Mordenheim's
 *   Monster): the distance is where the creature lands, not an area around the thrower, so the
 *   save keeps no template and no one-creature limit.
 * - "throws one ... creature ... up to 30 feet horizontally ... taking 3 (1d6) bludgeoning damage
 *   for every 10 feet it was thrown. A Large or smaller creature hit by this thrown target must
 *   succeed on a DC 13 Dexterity saving throw or take the same amount of damage and fall prone"
 *   (the Human Brawler): one roll serves both, so the struck creature's save carries the collision
 *   damage, scaled a die per step of the distance thrown, and the thrown creature takes that roll in
 *   full from the same card (also the only way to apply it when it hits a wall and no one saves),
 *   with the linked Prone for its fall. A throw that strikes nothing leaves the fall to the GM.
 */
export default class Throw extends StatusRider {

  /** The distance is a landing space, not an area: "throws a creature ... to a space ... within 30 feet". */
  get landingSpace(): boolean {
    return (/\bthrows\b[^.]*?\bcreature\b[^.]*?\bto (?:an? )?(?:unoccupied )?space\b[^.]*?\bwithin \d+ feet\b/i).test(this.text);
  }

  /** "up to 30 feet" and "3 (1d6) bludgeoning damage for every 10 feet it was thrown". */
  get collision(): { part: I5eDamagePart; steps: number; stepFeet: number } | null {
    const distance = this.text.match(/\bthrows\b[^.]*?\bup to (\d+) feet\b/i)?.[1];
    const per = this.text.match(/\d+ \((\d+)d(\d+)\) (\w+) damage for every (\d+) feet it (?:was|is) thrown/i);
    // the save must be the one that shares the collision roll
    if (!distance || !per || !(/\btake the same amount of damage\b/i).test(this.text)) return null;
    const steps = Math.floor(Number(distance) / Number(per[4]));
    if (steps < 1) return null;
    return {
      part: _MonsterFeatureSupport.basicDamagePart({
        number: Number(per[1]), denomination: Number(per[2]), types: [per[3].toLowerCase()],
        scalingMode: "whole", scalingNumber: Number(per[1]),
      }),
      steps,
      stepFeet: Number(per[4]),
    };
  }

  #scalingNote(collision: { steps: number; stepFeet: number }): string {
    return `Damage only if the thrown creature collides with a creature or object. Roll once: target each creature it hits for the save, `
      + `then apply the same roll in full, and Prone, to the thrown creature with the cards' Selected mode. `
      + `Scale by the distance thrown: one step per ${collision.stepFeet} feet, up to ${collision.steps * collision.stepFeet} feet; `
      + `a throw under ${collision.stepFeet} feet deals no damage.`;
  }

  override get activity(): IDDBActivityData | null {
    const base = super.activity;
    const collision = this.collision;
    if (collision) {
      return {
        ...(base ?? {}),
        activationCondition: this.#scalingNote(collision),
        removeDamageParts: true,
        damageParts: [collision.part],
        ...(collision.steps > 1 ? { addConsumptionScalingMax: `${collision.steps}` } : {}),
      };
    }
    if (this.landingSpace) {
      return {
        ...(base ?? {}),
        noTemplate: true,
        data: {
          ...(base?.data ?? {}),
          // the thrown creature and whoever is in the landing space
          target: targetPatch({ type: "creature", count: "", choice: false, special: "", override: true }),
        },
      };
    }
    return base;
  }

}
