import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { dropAutoChanges, itemActivity, itemFeature, itemProperty, itemUses, weaponRange } from "./_ItemActivities";
import { actionActivation, activityDuration, bonusActivation, damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Arc of the Alicorn (The Griffon's Saddlebag: Book Two): a longbow with a d10 damage die. Its 4
 * charges all return at dawn (the parse read the heal's 2d6 + 2 as the recharge): Flight (bonus
 * action, 1 charge: a 90-foot flying speed until the end of your turn, extended a turn per further
 * charge), Healing Horn (bonus action, 1 charge: 2d6 + 2 hit points to a creature within 60 feet),
 * and Trampling Arrow (1 charge spent as the ranged attack is made: its own attack with an extra 3d6
 * force on a hit, then a free DC 16 Strength save against Prone). DDB's always-on 90-foot fly speed
 * belongs to Flight.
 */
export default class ArcOfTheAlicorn extends WeaponProperties {

  static FLIGHT = "Flight";
  static TRAMPLE = "Trampling Arrow";
  static TRAMPLE_PRONE = "Trampling Arrow: Prone";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(ArcOfTheAlicorn.FLIGHT, {
        activationType: "bonus",
        charges: "1",
        condition: "Wings appear on your feet until the end of your turn; at the end of each of your turns, spend another charge (no action) to extend them",
        duration: activityDuration({ units: "turn" }),
        effects: true,
      }),
      itemActivity("Healing Horn", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        addItemConsume: true,
        itemConsumeValue: "1",
        noConsumeTargets: false,
        data: {
          healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, bonus: "2", types: ["healing"] }),
          duration: instantDuration(),
        },
      }, {
        activationOverride: bonusActivation("Fire an arrow of pure light at a creature you can see"),
        rangeOverride: feetRange("60"),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: templatePatch(),
          override: true,
        }),
      }),
      // the charge is spent when the attack is made, hit or miss
      itemActivity(ArcOfTheAlicorn.TRAMPLE, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        addItemConsume: true,
        itemConsumeValue: "1",
        noConsumeTargets: false,
        noeffect: true,
        // the factory's attunement gate skips attacks; the charge is the bow's magic
        requireMagic: true,
        data: {
          damage: damagePatch({ includeBase: true, parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["force"] })] }),
        } as Partial<I5eActivity>,
      }, {
        generateAttack: true,
        generateRange: false,
        generateTarget: false,
        activationOverride: actionActivation("A ranged attack with the bow whose arrow becomes a spectral pegasus. Against a prone target, it has Advantage instead of Disadvantage"),
      }),
      itemProperty(ArcOfTheAlicorn.TRAMPLE_PRONE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], dc: "16" },
        condition: "When a Trampling Arrow hits: the target saves or is knocked Prone",
        range: weaponRange(this),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Arc of the Alicorn: Wings",
        activityMatch: ArcOfTheAlicorn.FLIGHT,
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("90", 20, "system.attributes.movement.speeds.fly")],
        options: { transfer: false, durationSeconds: 6, expiry: "turnEnd", description: "A flying speed of 90 feet until the end of your turn." },
      },
      {
        name: "Status: Prone",
        activityMatch: ArcOfTheAlicorn.TRAMPLE_PRONE,
        statuses: ["prone"],
        // without an expiry the factory reads Flight's "until the end of your next turn"
        options: { transfer: false, durationSeconds: null, expiry: null },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "4", [{ period: "dawn", type: "recoverAll" }]),
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.damage.base.denomination", 10);
        dropAutoChanges(enricher.data, ["system.attributes.movement.speeds.fly"]);
      },
    };
  }

}
