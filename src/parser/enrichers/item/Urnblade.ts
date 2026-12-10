import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { itemActivity, itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Urnblade (The Griffon's Saddlebag: Book Two): a +1 scimitar of necrotic smoke (DDB's). Shadow Ally,
 * an action, detaches the wielder's shadow as a shadow under their command (the SRD summon table's
 * entry, which this extends). While it exists the blade's bonus is +2 (a self-enchantment adding 1,
 * used again to end it), and a reaction makes the shadow the target of an attack against a wielder
 * within 5 feet of it. An action dismisses it.
 *
 * Not automated: the bonus action that unseals and reseals the urn, the proficiency borrowed from
 * shortswords or longswords, and the cumulative 5 percent chance that the urn turns to dust each
 * time the shadow drops to 0 hit points.
 */
export default class Urnblade extends SRDSummonItem {

  static EMPOWERED = "Shadow Ally: Empowered Blade";

  static SHADOW_GUARD = "Shadow Guard";

  static DISMISS = "Dismiss Shadow";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...(super.additionalActivities ?? []).map((summon): IDDBAdditionalActivity => ({
        ...summon,
        build: {
          ...summon.build,
          activationOverride: {
            type: "action",
            value: 1,
            condition: "While holding the urn: your shadow becomes a shadow under your mental command. This shadow doesn't create a new shadow when a non-evil humanoid dies from its attacks. Use Shadow Ally: Empowered Blade while it exists",
          },
        },
      })),
      itemActivity(Urnblade.EMPOWERED, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "While the summoned shadow exists: the blade's bonus becomes +2. Use again when the shadow disappears",
        data: {
          enchant: { self: true },
          restrictions: { type: "weapon", allowMagical: true },
          duration: specialDuration("While the summoned shadow exists"),
        },
      }),
      itemFeature(Urnblade.SHADOW_GUARD, {
        activationType: "reaction",
        condition: "You are the target of an attack while within 5 feet of the shadow: command it to become the attack's target instead",
      }),
      itemFeature(Urnblade.DISMISS, {
        activationType: "action",
        condition: "Dismiss the shadow; your cast shadow returns",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...super.effects,
      {
        type: "enchant",
        name: Urnblade.EMPOWERED,
        activityMatch: Urnblade.EMPOWERED,
        magicalBonus: { nameAddition: "Shadow Ally", bonus: "1", mode: "add", makeMagical: true },
        // the urnblade's only enchant activity: using it again removes the enchantment
        changes: [DDBEnricherData.ChangeHelper.overrideChange("End Empowered Blade", 20, "activities[enchant].name")],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "While the summoned shadow exists, the urnblade's bonus to attack and damage rolls becomes +2.",
        },
      },
    ];
  }

}
