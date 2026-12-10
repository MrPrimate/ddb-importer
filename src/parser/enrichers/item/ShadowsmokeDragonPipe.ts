import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Shadowsmoke Dragon Pipe (The Griffon's Saddlebag: Book One): 4 charges, 1d3 + 1 back at dawn (DDB's). A
 * Magic action and a charge blow a smoke ring at you or an ally you can see within 30 feet (Blow a Smoke
 * Ring, DDB's utility given one target and no area): the target turns Invisible at once (Vanished) or wears
 * the ring for 1 minute (Smoke Ring) and later turns Invisible as a Bonus Action (Use the Smoke Ring). The
 * invisibility lasts until the start of its next turn or until it attacks, deals damage or casts a spell.
 */
export default class ShadowsmokeDragonPipe extends DDBEnricherData {

  static RING = "Blow a Smoke Ring";

  static VANISH = "Use the Smoke Ring";

  override get activity(): IDDBActivityData {
    return {
      name: ShadowsmokeDragonPipe.RING,
      activationCondition: "Yourself or an ally you can see. It chooses to turn Invisible at once (Vanished) or wear the ring (Smoke Ring); a creature wears one smoke ring at a time",
      overrideActivation: true,
      targetType: "ally",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: feetRange("30"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(ShadowsmokeDragonPipe.VANISH, {
        activationType: "bonus",
        condition: "The creature wearing a smoke ring uses it on its turn: remove Smoke Ring and apply Vanished. The pipe lives on your sheet, so you or the GM use this for an ally wearing the ring",
        targetCreature: true,
        rangeSpecial: "The creature wearing the ring",
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const vanish = "Invisible until the start of your next turn, or until you make an attack roll, deal damage or cast a spell.";
    return [
      {
        name: "Shadowsmoke Dragon Pipe: Vanished",
        activitiesMatch: [ShadowsmokeDragonPipe.RING, ShadowsmokeDragonPipe.VANISH],
        statuses: ["Invisible"],
        // with DAE and midi the invisibility also ends on an attack, a spell or dealt damage
        daeSpecialDurations: ["1Attack", "1Spell", "DamageDealt"],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "targetStart",
          description: vanish,
        },
      },
      {
        name: "Shadowsmoke Dragon Pipe: Smoke Ring",
        activityMatch: ShadowsmokeDragonPipe.RING,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "You wear a ring of smoke for 1 minute. As a Bonus Action you can use it to turn Invisible (Use the Smoke Ring).",
        },
      },
    ];
  }

}
