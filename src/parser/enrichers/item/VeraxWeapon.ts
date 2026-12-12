import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity } from "./_ItemActivities";
import { enchantRestrictions, permanentDuration, selfEnchant } from "../data/ActivityShapes";

/**
 * Verax Weapon (The Griffon's Saddlebag: Book Two), every weapon record: +1 (DDB's), and
 * a creature type chosen from the item's table, whose blood was used to forge it. An attack with it
 * against a creature of that type that would have Disadvantage is made normally instead.
 *
 * The type is a self-enchantment with a profile per type: the profile renames the weapon and carries
 * a transferring effect rider whose AC5e flag rolls normally when the roll has Disadvantage and the
 * target is of the chosen type. The flag compares the attacking item with the item carrying the
 * rider (AC5e's `originItem`), so two copies of one Verax weapon keep their own types. Without AC5e
 * the rider only describes the rule. Midi has no flag for a normal roll against one creature type.
 */
export default class VeraxWeapon extends DDBEnricherData {

  static CHOOSE = "Choose Creature Type";

  /** The item's d10 table. */
  static CREATURE_TYPES = [
    "aberration", "beast", "celestial", "dragon", "fey", "fiend", "giant", "humanoid", "monstrosity", "undead",
  ];

  static profileId(creatureType: string): string {
    return utils.namedIDStub(`Verax ${creatureType}`, { prefix: "ench", postfix: "ef" });
  }

  static riderId(creatureType: string): string {
    return utils.namedIDStub(`Verax ${creatureType} Hunt`, { prefix: "ddb" });
  }

  /**
   * DDB's root is an ammunition record: AC5e reads the launcher as the attack's item, so a rider
   * gated on the root's identifier could never match. It keeps DDB's parse.
   */
  get isRoot(): boolean {
    return this.data.type !== "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isRoot) return [];
    return [
      itemActivity(VeraxWeapon.CHOOSE, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "The creature type whose blood was used to forge the weapon (choose or roll a d10)",
        data: {
          enchant: selfEnchant(),
          restrictions: enchantRestrictions({ allowMagical: true }),
          duration: permanentDuration(),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isRoot) return [];
    const helper = DDBEnricherData.ChangeHelper;
    const profiles: IDDBEffectHint[] = VeraxWeapon.CREATURE_TYPES.map((creatureType) => {
      const label = utils.capitalize(creatureType);
      return {
        type: "enchant",
        name: `Verax: ${label}`,
        activityMatch: VeraxWeapon.CHOOSE,
        changes: [
          helper.overrideChange(`{} (${label})`, 20, "name"),
          // another profile swaps the type, this one removes it
          helper.overrideChange("Change Creature Type", 20, "activities[enchant].name"),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: `Forged with ${creatureType} blood.`,
        },
        data: {
          _id: VeraxWeapon.profileId(creatureType),
          flags: {
            ddbimporter: {
              effectIdLevel: { min: null, max: null },
              effectRiders: [VeraxWeapon.riderId(creatureType)],
            },
          },
        },
      };
    });
    const riders: IDDBEffectHint[] = VeraxWeapon.CREATURE_TYPES.map((creatureType) => {
      const label = utils.capitalize(creatureType);
      return {
        // a rider of the type's profile: dnd5e suppresses it here and creates a live copy with the enchantment
        name: `Verax: Hunts ${label}`,
        options: {
          transfer: true,
          durationSeconds: null,
          description: `When you attack a creature of the ${creatureType} type with this weapon and would make the attack roll with Disadvantage, you make it normally instead.`,
        },
        data: { _id: VeraxWeapon.riderId(creatureType) },
        // the standalone hasTransitDisadvantage segment is checked after AC5e collects its own
        // Disadvantage sources; a normal roll rather than noDisadvantage keeps a cancelled Advantage cancelled
        ac5eChanges: [
          helper.ac5eChange(
            `enforceMode=normal; hasTransitDisadvantage; opponentActor.creatureType.includes('${creatureType}') && item.id === originItem.id; name=Verax Weapon`,
            20,
            "flags.automated-conditions-5e.attack.info",
          ),
        ],
      };
    });
    return [...profiles, ...riders];
  }

}
