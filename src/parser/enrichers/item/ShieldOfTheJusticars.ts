import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

/**
 * Shield of the Justicars (The Griffon's Saddlebag: Book Two): +1 AC on top of the shield's own
 * (DDB's). 4 charges, 1d4 back at dawn (DDB's): when a creature you can see within 30 feet casts a
 * spell, your reaction and a charge force a DC 15 Constitution save; on a failure it takes -2 to its
 * spell attack bonus and spell save DC until the end of the turn, including the triggering spell
 * (Discordant Pulse).
 */
export default class ShieldOfTheJusticars extends DDBEnricherData {

  static PULSE = "Discordant Pulse";

  override get activity(): IDDBActivityData {
    return {
      name: ShieldOfTheJusticars.PULSE,
      activationType: "reaction",
      activationCondition: "A creature you can see within 30 feet of you casts a spell: speak the shield's command word",
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: feetRange("30"),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const attacks = [
      helper.addChange("-2", 20, "system.rolls.attack.msak.bonus"),
      helper.addChange("-2", 20, "system.rolls.attack.rsak.bonus"),
    ];
    const description = "-2 to spell attack rolls and spell save DC until the end of the turn, including against the triggering spell.";
    const pulse: IDDBEffectHint = {
      name: "Shield of the Justicars: Discordant Pulse",
      activityMatch: ShieldOfTheJusticars.PULSE,
      changes: attacks,
      options: { transfer: false, expiry: "turnEnd", description },
    };
    return [
      {
        ...pulse,
        // AC5e lowers the DC as the spell is used, a fixed DC included
        options: { ...pulse.options, description: `${description} Apply it by hand to a flat attack bonus, and to a save card already posted.` },
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange("bonus=-2; isSpell", 20, "flags.automated-conditions-5e.save.modifyDC")],
      },
      {
        ...pulse,
        ac5eNever: true,
        // dnd5e adds this to every ability's DC, so it lowers non-spell save DCs too
        changes: [...attacks, helper.addChange("-2", 20, "system.bonuses.spell.dc")],
        options: { ...pulse.options, description: `${description} Apply it by hand to a flat attack bonus or fixed DC, and to a save card already posted. It also lowers the creature's other save DCs.` },
      },
    ];
  }

}
