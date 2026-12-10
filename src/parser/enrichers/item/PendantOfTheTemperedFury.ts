import DDBEnricherData from "../data/DDBEnricherData";
import EffectGenerator from "../effects/EffectGenerator";
import utils from "../../../lib/Utils";
import { itemActivity } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Pendant of the Tempered Fury (The Griffon's Saddlebag: Book One): with no armor and no Shield,
 * Bludgeoning, Piercing and Slashing damage you take is reduced by 3 (gated on dnd5e 6.1, ungated
 * before). 3 charges, 1d3 back at dawn (DDB's): a Bonus Action and a charge set your hands aflame for 1
 * minute, Unarmed Strikes dealing Fire or their normal type and an extra 1d4 Fire damage (Ignite Your
 * Hands, an enchantment on the Unarmed Strike), shedding light (a rider of the enchantment).
 */
export default class PendantOfTheTemperedFury extends DDBEnricherData {

  static IGNITE = "Ignite Your Hands";

  static LIGHT_ID = utils.namedIDStub("Pendant Tempered Fury Light", { prefix: "ddb" });

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(PendantOfTheTemperedFury.IGNITE, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        data: {
          duration: activityDuration({ units: "minute", value: "1" }),
          restrictions: { type: "weapon", allowMagical: true },
        } as Partial<I5eActivity>,
      }, {
        activationOverride: {
          type: "bonus",
          value: 1,
          condition: "Enchant your Unarmed Strike: your hands burn with harmless flame, shedding light, until the enchantment ends or you quench them as a Bonus Action",
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const unarmored = EffectGenerator.UNARMORED_AC_CONDITION;
    const reductions = ["bludgeoning", "piercing", "slashing"].map((type) => {
      const change = helper.unsignedAddChange("-3", 20, `system.traits.dm.amount.${type}`);
      if (unarmored) change.conditions = helper.conditions([unarmored, { k: "attributes.ac.equippedShield", o: "empty", v: true }]);
      return change;
    });
    return [
      {
        name: "Pendant of the Tempered Fury: Tempered",
        changes: reductions,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While you wear no armor and wield no Shield, Bludgeoning, Piercing and Slashing damage you take is reduced by 3.",
        },
      },
      {
        type: "enchant",
        name: PendantOfTheTemperedFury.IGNITE,
        activityMatch: PendantOfTheTemperedFury.IGNITE,
        changes: [
          helper.overrideChange("{} (Burning)", 30, "name"),
          helper.addChange("fire", 30, "system.damage.base.types"),
          helper.unsignedAddChange(
            JSON.stringify({ number: 1, denomination: 4, bonus: "", types: ["fire"] }),
            20,
            "activities[attack].damage.parts",
          ),
        ],
        options: {
          durationSeconds: 60,
          description: "Your burning Unarmed Strikes deal Fire damage or their normal type (your choice), and an extra 1d4 Fire damage on a hit.",
        },
        data: {
          flags: {
            ddbimporter: {
              effectIdLevel: { min: null, max: null },
              activityRiders: [],
              effectRiders: [PendantOfTheTemperedFury.LIGHT_ID],
            },
          },
        },
      },
      {
        // rider created alongside the enchantment; it transfers to reach the token
        name: "Pendant of the Tempered Fury: Burning Hands",
        tokenChanges: [
          helper.upgradeChange(10, 20, "token.light.bright"),
          helper.upgradeChange(20, 20, "token.light.dim"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Your burning hands shed Bright Light in a 10-foot radius and Dim Light for an additional 10 feet.",
        },
        data: {
          _id: PendantOfTheTemperedFury.LIGHT_ID,
        },
      },
    ];
  }

}
