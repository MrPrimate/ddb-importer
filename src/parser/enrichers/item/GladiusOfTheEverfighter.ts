import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId, srdWeaponForms } from "./_ItemActivities";
import { activityDuration, enchantRestrictions, permanentDuration, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Gladius of the Everfighter (The Griffon's Saddlebag: Book Two): a +3 sentient gladius (DDB's).
 * While you hold it you gain an extra use of Second Wind and of Action Surge (Action Surge still
 * only once a turn): an enchantment adding 1 to each feature's maximum uses, applied to both on a
 * character import, by hand otherwise. An action transforms it into any simple or martial melee
 * weapon for 1 minute: a self-enchantment with one profile per base weapon of the system's SRD
 * pack for the item's ruleset, taking that weapon's type, damage, properties, mastery and thrown
 * range. While it is applied the activity is a bonus action: picking another form changes it (dnd5e
 * swaps the profile, starting a new minute) and picking the active one reverts the gladius. It
 * returns to your hand after a ranged attack while it has the thrown property (by hand).
 */
export default class GladiusOfTheEverfighter extends DDBEnricherData {

  static VIGOR = "Everfighter's Vigor";
  static VIGOR_ACTIVITY_ID = utils.namedIDStub(GladiusOfTheEverfighter.VIGOR, { prefix: "ddbItem" });
  static VIGOR_EFFECT_ID = utils.namedIDStub(GladiusOfTheEverfighter.VIGOR, { prefix: "ench", postfix: "ef" });
  static MUTABLE = "Mutable Form";
  static MUTABLE_ACTIVITY_ID = itemActivityId(GladiusOfTheEverfighter.MUTABLE);

  /** Filled by the Mutable Form activity's build, which runs before the effects are made. */
  forms: ITrickWeaponForm[] = [];

  /** The changes that turn the gladius into a form: it keeps its magic, and its weapon properties become the form's. */
  formChanges(form: ITrickWeaponForm): IActiveEffectChangeData[] {
    const helper = DDBEnricherData.ChangeHelper;
    const activity = `system.activities.${GladiusOfTheEverfighter.MUTABLE_ACTIVITY_ID}`;
    const changes = [
      helper.overrideChange(`{} (${form.label})`, 20, "name"),
      // the gladius has two enchant activities, so this one is named by id
      helper.overrideChange("Change Form or Revert", 20, `${activity}.name`),
      helper.overrideChange("bonus", 20, `${activity}.activation.type`),
      helper.overrideChange(form.typeValue, 20, "system.type.value"),
      helper.overrideChange(form.baseItem, 20, "system.type.baseItem"),
      helper.overrideChange(form.number, 20, "system.damage.base.number"),
      helper.overrideChange(form.denomination, 20, "system.damage.base.denomination"),
      helper.overrideChange(form.damageType, 20, "system.damage.base.types"),
    ];
    // dnd5e offers an item's mastery to any actor with mastery of its base weapon, whatever the
    // item's rules, so a 2014 form (no mastery) clears the gladius's own
    changes.push(helper.overrideChange(form.mastery, 20, "system.mastery"));
    // no versatile change: dnd5e rolls a versatile weapon two-handed one die size up, which is
    // every SRD weapon's versatile damage
    // dnd5e clears the range of a melee weapon that cannot be thrown, so only thrown forms set one
    if (typeof form.range.long === "number") {
      changes.push(helper.overrideChange(form.range.value, 20, "system.range.value"));
      changes.push(helper.overrideChange(form.range.long, 20, "system.range.long"));
    }
    // an override of the whole set would store its JSON text as one bogus property and lose "mgc",
    // so only the properties the form gains or loses change; a "-" prefix removes one
    const current = (this.data.system.properties ?? []) as string[];
    const target = [...form.properties, "mgc"];
    for (const property of target.filter((p) => !current.includes(p))) {
      changes.push(helper.addChange(property, 20, "system.properties"));
    }
    for (const property of current.filter((p) => !target.includes(p))) {
      changes.push(helper.addChange(`-${property}`, 20, "system.properties"));
    }
    return changes;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(GladiusOfTheEverfighter.VIGOR, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "Enchant your Second Wind and your Action Surge while you hold the gladius (Action Surge can still be used only once on a turn); remove the enchantments when you stop holding it",
        data: {
          duration: permanentDuration(),
          restrictions: enchantRestrictions({ type: "feat", allowMagical: true }),
        },
      }),
      itemActivity(GladiusOfTheEverfighter.MUTABLE, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "action",
        activationCondition: "Speak the command word: the gladius becomes the simple or martial melee weapon you pick and glimmers gold, mutable for 1 minute. While mutable, a bonus action changes its form (pick another form; the minute starts again, so end it by hand when the first minute is up) or ends it early (pick the active form). With the thrown property, it flies back to your hand after a ranged attack",
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: activityDuration({ units: "minute", value: "1" }),
        },
        func: async () => {
          this.forms = await srdWeaponForms({ is2014: this.is2014 ?? false, typeValues: ["simpleM", "martialM"] });
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: GladiusOfTheEverfighter.VIGOR,
        activityMatch: GladiusOfTheEverfighter.VIGOR,
        // a formula string takes the addition as text: "1" becomes "1 + 1", "@scale..." keeps working
        changes: [DDBEnricherData.ChangeHelper.addChange(" + 1", 20, "system.uses.max")],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "One additional use of this feature while you hold the Gladius of the Everfighter.",
        },
        data: {
          _id: GladiusOfTheEverfighter.VIGOR_EFFECT_ID,
          system: { magical: false },
        },
      },
      ...this.forms.map((form): IDDBEffectHint => ({
        type: "enchant",
        name: `${GladiusOfTheEverfighter.MUTABLE}: ${form.label}`,
        activityMatch: GladiusOfTheEverfighter.MUTABLE,
        changes: this.formChanges(form),
        options: {
          showIcon: 2,
          durationSeconds: null,
          expiry: null,
          description: [
            `The gladius is a ${form.label.toLowerCase()} while mutable. Use the activity again to change its form or to revert it.`,
            form.special,
          ].filter(Boolean).join(" "),
        },
        data: { _id: utils.namedIDStub(form.baseItem, { prefix: "mutForm" }) },
      })),
    ];
  }

  override get override(): IDDBOverrideData {
    const transfer: IDDBImporterTransferEnchantmentFlags = {
      targetItemMatches: [
        { field: "type", value: "feat" },
        { field: "system.identifier", value: ["second-wind", "action-surge"] },
      ],
      effectId: GladiusOfTheEverfighter.VIGOR_EFFECT_ID,
      activityId: GladiusOfTheEverfighter.VIGOR_ACTIVITY_ID,
    };
    return {
      data: {
        // native proficiency follows the current form, not the imported gladius's proficiency
        system: { proficient: null },
        flags: {
          ddbimporter: this.ddbParser.isMuncher ? {} : { transferEnchantment: transfer },
        },
      },
    };
  }

}
