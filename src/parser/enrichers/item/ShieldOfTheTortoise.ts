import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Shield of the Tortoise (The Book of Many Things): +1 AC beyond the shield's own (its armor magical
 * bonus, set as DDB's AC modifier already does). Curse while attuned (until remove curse): your speed is halved (the
 * movement multiplier) and your initiative d20 is treated as a 1 (the initiative roll maximum).
 */
export default class ShieldOfTheTortoise extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Shield of the Tortoise: Curse",
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Cursed and sluggish: your speed is halved, and your initiative d20 roll is treated as a 1. You can't discard the shield until a remove curse spell or similar magic ends the curse.",
      },
      changes: [
        helper.multiplyChange("0.5", 30, "system.attributes.movement.multiplier"),
        helper.overrideChange("1", 30, "system.attributes.init.roll.max"),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.armor.magicalBonus", "1");
      },
    };
  }

}
