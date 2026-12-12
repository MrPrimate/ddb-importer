import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId, srdWeaponForms } from "./_ItemActivities";
import { attackPatch, damagePatch, selfEnchant, specialDuration, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Rod of Mercurial Form (Tal'Dorei Campaign Setting Reborn): a steel rod, stubbed as an improvised
 * weapon. As a Bonus Action its holder names any simple or martial weapon and the rod becomes an
 * ordinary weapon of that type: a self-enchantment with one profile per base weapon of the system's
 * SRD pack for the item's ruleset, taking that weapon's type, damage, properties, mastery and range.
 * An ordinary weapon is not magical, so the form drops the rod's Magical property. As a ranged weapon
 * it makes its own ammunition (the Ammunition property dropped). Picking another form changes it;
 * picking the active one turns it back into the rod.
 */
export default class RodOfMercurialForm extends DDBEnricherData {

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  static TRANSFORM = "Name a Weapon";

  static TRANSFORM_ID = itemActivityId(RodOfMercurialForm.TRANSFORM);

  /** Filled by the Name a Weapon build, which runs before the effects are made. */
  forms: ITrickWeaponForm[] = [];

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "weapon",
      parsingType: "weapon",
      systemType: { value: "improv", baseItem: "" },
    };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      allowCritical: true,
      noeffect: true,
      data: {
        attack: attackPatch({ type: "", classification: "weapon" }),
        damage: damagePatch({ includeBase: true, parts: [] }),
      },
    };
  }

  /** The changes that make the rod a form: its name, type, damage, mastery, range and properties. */
  formChanges(form: ITrickWeaponForm): IActiveEffectChangeData[] {
    const helper = DDBEnricherData.ChangeHelper;
    const changes = [
      helper.overrideChange(`{} (${form.label})`, 20, "name"),
      helper.overrideChange("Change Form or Revert", 20, `system.activities.${RodOfMercurialForm.TRANSFORM_ID}.name`),
      helper.overrideChange(form.typeValue, 20, "system.type.value"),
      helper.overrideChange(form.baseItem, 20, "system.type.baseItem"),
      helper.overrideChange(form.number, 20, "system.damage.base.number"),
      helper.overrideChange(form.denomination, 20, "system.damage.base.denomination"),
      // a 2014 form has no mastery, which also clears one the rod could otherwise offer
      helper.overrideChange(form.mastery, 20, "system.mastery"),
      // dnd5e fills a blank attack type from the rod's own before the enchantment applies
      helper.overrideChange(form.attackType, 20, "activities[attack].attack.type.value"),
    ];
    // a flat-damage form (the Blowgun's 1); the rod has no bonus of its own
    if (form.bonus) changes.push(helper.overrideChange(form.bonus, 20, "system.damage.base.bonus"));
    // a form with no damage (a 2014 Net) rolls none, so the rod's damage type can stay
    if (form.damageType) changes.push(helper.overrideChange(form.damageType, 20, "system.damage.base.types"));
    // dnd5e clears the range of a melee weapon that cannot be thrown and derives reach from the property
    if (typeof form.range.long === "number") {
      changes.push(helper.overrideChange(form.range.value, 20, "system.range.value"));
      changes.push(helper.overrideChange(form.range.long, 20, "system.range.long"));
    }
    // an override of the whole set would store its JSON text as one bogus property, so only the
    // properties the form gains or loses change; a "-" prefix removes one
    const current = (this.data.system.properties ?? []) as string[];
    const target = form.properties.filter((property) => !["amm", "mgc"].includes(property));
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
      itemActivity(RodOfMercurialForm.TRANSFORM, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "While holding the rod, speak the name of a simple or martial weapon: the rod becomes an ordinary weapon of that type (pick it). Pick another form to change it, or the active one to turn it back into the rod. As a ranged weapon it creates its own ammunition, which disappears after the attack",
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: specialDuration("Until you name another weapon or it turns back into the rod"),
        },
        func: async () => {
          this.forms = await srdWeaponForms({ is2014: this.is2014 ?? false, typeValues: ["simpleM", "martialM", "simpleR", "martialR"] });
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return this.forms.map((form): IDDBEffectHint => ({
      type: "enchant",
      name: `Mercurial Form: ${form.label}`,
      activityMatch: RodOfMercurialForm.TRANSFORM,
      changes: this.formChanges(form),
      options: {
        showIcon: 2,
        durationSeconds: null,
        expiry: null,
        description: [
          `The rod is an ordinary ${form.label.toLowerCase()}. Use the activity again to change its form or to turn it back into the rod.`,
          form.special,
        ].filter(Boolean).join(" "),
      },
      data: { _id: utils.namedIDStub(form.baseItem, { prefix: "mrcForm" }) },
    }));
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          damage: {
            base: { number: 1, denomination: 4, types: ["bludgeoning"], bonus: "", custom: { enabled: false, formula: "" }, scaling: { number: 1 } },
          },
          range: { value: null, long: null, reach: null, units: "ft" },
          mastery: "",
          // native proficiency follows the current form
          proficient: null,
        },
      },
    };
  }

}
