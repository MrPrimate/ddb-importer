import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemUses } from "./_ItemActivities";
import { activityDuration, permanentDuration, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Amulet of the Lycanthrope (The Griffon's Saddlebag: Book Two).
 *
 * Bestial Form, if you're not a lycanthrope: a bonus action enchants your Unarmed Strike for 1 minute
 * so it deals 1d8 + modifier slashing (the modifier is the strike's own, Strength unless it uses
 * Dexterity), and a rider grants Advantage on Perception checks relying on hearing or smell (an
 * AC5e opt-in). It returns after 12 hours or at dusk, whichever comes first (dusk; within a day of a
 * full moon, 6 hours, by hand).
 *
 * Lycanthropes instead enchant each natural weapon of their animal or hybrid form while wearing it:
 * an extra 1d8 necrotic on its attack, magical, and +3 to its save DC (the bite's curse save; a
 * claw has no save, so it only takes the damage).
 */
export default class AmuletOfTheLycanthrope extends DDBEnricherData {

  static FORM = "Bestial Form";

  static LYCANTHROPE = "Empower Claws or Bite";

  static SENSES_ID = utils.namedIDStub("Bestial Senses", { prefix: "ddb" });

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: AmuletOfTheLycanthrope.FORM,
      activationType: "bonus",
      activationCondition: "Enchant your Unarmed Strike. You aren't a lycanthrope; ends early at 0 hit points or when you revert as a bonus action. Returns after 12 hours or at dusk (6 hours within a day of a full moon)",
      overrideActivation: true,
      addItemConsume: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
        restrictions: weaponRestrictions({ allowMagical: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(AmuletOfTheLycanthrope.LYCANTHROPE, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "You're a lycanthrope: enchant each claw and bite of your animal or hybrid form while you wear the amulet",
        data: {
          duration: permanentDuration(),
          restrictions: weaponRestrictions({ categories: ["natural"], allowMagical: true }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        type: "enchant",
        name: "Bestial Claws",
        activityMatch: AmuletOfTheLycanthrope.FORM,
        // above Martial Arts' custom die (priority 10); dnd5e adds @mod to a weapon's base damage
        // only when the formula lacks it
        changes: [
          helper.overrideChange("{} (Bestial Claws)", 30, "name"),
          helper.overrideChange("true", 30, "system.damage.base.custom.enabled"),
          helper.overrideChange("1d8 + @mod", 30, "system.damage.base.custom.formula"),
          helper.overrideChange("slashing", 30, "system.damage.base.types"),
        ],
        options: {
          durationSeconds: 60,
          description: "Claws as natural weapons for unarmed strikes: 1d8 + Strength modifier slashing damage instead of bludgeoning.",
        },
        data: {
          flags: {
            ddbimporter: {
              effectRiders: [AmuletOfTheLycanthrope.SENSES_ID],
            },
          },
        },
      },
      {
        name: "Bestial Senses",
        ac5eChanges: [
          helper.ac5eChange("optin; skill.prc; name=Bestial Senses; description=Wisdom (Perception) check that relies on hearing or smell", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on Wisdom (Perception) checks that rely on hearing or smell while in your bestial form.",
        },
        data: { _id: AmuletOfTheLycanthrope.SENSES_ID },
      },
      {
        type: "enchant",
        name: "Amulet of the Lycanthrope",
        activityMatch: AmuletOfTheLycanthrope.LYCANTHROPE,
        changes: [
          helper.overrideChange("{} (Amulet of the Lycanthrope)", 20, "name"),
          helper.addChange("mgc", 20, "system.properties"),
          helper.unsignedAddChange(
            JSON.stringify({ number: 1, denomination: 8, bonus: "", types: ["necrotic"] }),
            20,
            "activities[attack].damage.parts",
          ),
          helper.addChange("3", 20, "activities[save].save.dc.bonus"),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "While you wear the amulet in your animal or hybrid form, this attack deals an extra 1d8 necrotic damage, counts as magical, and its save DC increases by 3.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dusk", type: "recoverAll" }]);
  }

}
