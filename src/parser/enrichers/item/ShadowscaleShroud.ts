import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemFeature } from "./_ItemActivities";
import { activityDuration, activityRoll, feetRange, limitedUses, selfRange } from "../data/ActivityShapes";

/**
 * Shadowscale Shroud (The Griffon's Saddlebag: Book Two), +2 scale mail with necrotic resistance and
 * no Stealth Disadvantage (DDB's), which ignores Sunlight Sensitivity (by hand). Hiding in dim light or
 * darkness takes +5 to the roll (an opt-in, in place of DDB's +5 to every Stealth check). Shadow
 * Shift: in dim light or darkness, an action turns you invisible for up to 10 minutes with resistance
 * to all damage but force and radiant, once per dusk; a bonus action then teleports you 30 feet to
 * another dim or dark space (Shadow Step). Using it again before dusk costs 6 Hit Dice, rolled for
 * force damage that ignores resistance and immunity, or a level of exhaustion (Strained Shadow Shift).
 */
export default class ShadowscaleShroud extends DDBEnricherData {

  static SHIFT = "Shadow Shift";

  static STRAINED = "Strained Shadow Shift";

  override get activity(): IDDBActivityData {
    return {
      name: ShadowscaleShroud.SHIFT,
      activationType: "action",
      activationCondition: "While in dim light or darkness. You become visible early if you enter bright light, attack or cast a spell, or by using a bonus action",
      targetType: "self",
      noTemplate: true,
      addActivityConsume: true,
      data: {
        uses: limitedUses({ max: "1", period: "dusk" }),
        duration: activityDuration({ units: "minute", value: "10" }),
        range: selfRange(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const strained = itemFeature(ShadowscaleShroud.STRAINED, {
      activationType: "action",
      condition: "Shadow Shift again before the next dusk, in dim light or darkness: expend 6 Hit Dice and take the rolled total as force damage, which ignores resistance and immunity (apply it by hand); or instead untick the Hit Dice and suffer one level of exhaustion",
      duration: activityDuration({ units: "minute", value: "10" }),
      roll: activityRoll({ formula: "@consumed.hd", name: "Force Damage" }),
      effects: true,
    });
    foundry.utils.mergeObject(strained.overrides as object, {
      noConsumeTargets: false,
      additionalConsumptionTargets: [{ type: "hitDice", target: "largest", value: "6", scaling: { mode: "", formula: "" } }],
    });
    return [
      strained,
      itemFeature("Shadow Step", {
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activationType: "bonus",
        condition: "While invisible from Shadow Shift: teleport to an unoccupied space you can see that is also in dim light or darkness",
        range: feetRange("30"),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Hiding in dim light or darkness while wearing the armor: +5 to the roll.";
    return [
      {
        name: "Shadowscale Shroud: Hiding",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("optin; skill.ste; bonus=5; name=Shadowscale Shroud; description=Hiding in dim light or darkness", 20, "flags.automated-conditions-5e.skill.bonus"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: "Shadowscale Shroud: Hiding",
        ac5eNever: true,
        changes: [helper.unsignedAddChange("5", 20, "system.skills.ste.roll.bonus")],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect while you hide there.` },
      },
      {
        name: "Shadowscale Shroud: Shadow Shift",
        activitiesMatch: [ShadowscaleShroud.SHIFT, ShadowscaleShroud.STRAINED],
        statuses: ["Invisible"],
        changes: DDBEnricherData.allDamageTypes(["force", "radiant"])
          .map((type) => helper.addChange(type, 20, "system.traits.dr.value")),
        options: {
          transfer: false,
          durationSeconds: 600,
          description: "Invisible for up to 10 minutes, with resistance to all damage except force and radiant, and you can't be targeted by divination magic or perceived through magical scrying sensors against your will. It ends if you enter bright light, attack or cast a spell, or use a bonus action to end it.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.skills.ste.roll.bonus"]);
      },
    };
  }

}
