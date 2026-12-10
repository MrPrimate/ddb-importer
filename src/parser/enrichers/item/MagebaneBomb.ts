import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Magebane Bomb (Grim Hollow Campaign Guide): one throw, a ranged weapon attack (as an improvised
 * thrown weapon, 20/60 feet, as the text gives no range) dealing 1d6 Acid damage on a hit, where
 * DDB's modifier reads 3d6. Hitting a weapon gives it -1 to attack and damage rolls, and armor -1 to
 * Armor Class, until its wielder or wearer finishes a Long Rest; a spellcaster hit has -1 to spell
 * attacks and spell save DCs for 1 minute. The weapon and armor penalties sit on the actor (every
 * weapon attack, or Armor Class), as an effect can't single out an item it is applied beside; their
 * descriptions say to remove them when the item is put away.
 */
export default class MagebaneBomb extends DDBEnricherData {

  static THROW = "Throw Bomb";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: MagebaneBomb.THROW,
      activationType: "action",
      activationCondition: "Throw the container at an enemy's weapon or armor, or at a spellcaster",
      overrideActivation: true,
      addItemConsume: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: "20", long: 60, units: "ft", special: "", override: true },
        attack: { ability: "dex", bonus: "", flat: false, type: { value: "ranged", classification: "weapon" } },
        damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["acid"] })] },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get documentStub(): IDDBDocumentStub {
    return consumableStub();
  }

  // one of the stack per throw, kept at quantity 0 so the last throw's card stays usable
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const untilRest = "Remove it when the wielder or wearer finishes a Long Rest.";
    return [
      {
        name: "Magebane: Weapon",
        activityMatch: MagebaneBomb.THROW,
        changes: ["mwak", "rwak"].flatMap((type) => [
          helper.signedAddChange("-1", 20, `system.rolls.attack.${type}.bonus`),
          helper.signedAddChange("-1", 20, `system.rolls.damage.${type}.bonus`),
        ]),
        options: { transfer: false, durationSeconds: null, expiry: null, description: `The targeted weapon takes a -1 penalty to attack and damage rolls. This effect applies it to every weapon attack: disable it while attacking with another weapon. ${untilRest}` },
      },
      {
        name: "Magebane: Armor",
        activityMatch: MagebaneBomb.THROW,
        changes: [helper.signedAddChange("-1", 20, "system.attributes.ac.bonus")],
        options: { transfer: false, durationSeconds: null, expiry: null, description: `The targeted armor takes a -1 penalty to Armor Class. Disable this effect while the armor is not worn. ${untilRest}` },
      },
      {
        name: "Magebane: Spellcaster",
        activityMatch: MagebaneBomb.THROW,
        changes: [
          helper.signedAddChange("-1", 20, "system.rolls.attack.msak.bonus"),
          helper.signedAddChange("-1", 20, "system.rolls.attack.rsak.bonus"),
          helper.signedAddChange("-1", 20, "system.bonuses.spell.dc"),
        ],
        options: { transfer: false, durationSeconds: 60, description: "-1 penalty to hit with spell attacks, and the DCs of saving throws against your spells decrease by 1." },
      },
    ];
  }

}
