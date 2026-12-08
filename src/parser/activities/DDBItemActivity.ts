import { logger } from "../../lib/_module";
import DDBBasicActivity from "./DDBBasicActivity";
import { IActionData } from "../item/DDBItem";
import type DDBItem from "../item/DDBItem";

interface IDDBItemActivity {
  name?: string;
  type: IDDBActivityType;
  ddbParent: DDBItem;
  nameIdPrefix?: string | null;
  nameIdPostfix?: string | null;
  id?: string | null;
}

export default class DDBItemActivity extends DDBBasicActivity {
  actionData: IActionData;
  declare ddbParent: DDBItem;

  /** Whether an item has a pool of uses to spend: a max that is not blank or zero. */
  static hasUsesPool(data: { system: object }): boolean {
    const max = (data.system as { uses?: { max?: string | number | null } }).uses?.max;
    return max !== undefined && max !== null && !["", "0"].includes(String(max));
  }

  override _init() {
    logger.debug(`Generating DDBItemActivity ${this.name ?? this.type ?? "?"} for ${this.ddbParent.name}`);
  }


  /**
   * The duration the item's text gives, except on a weapon's attack: a strike lasts no time, so the
   * first duration in the text belongs to another property (a lit blade's minute, a day of the
   * wielder's other powers) and the attack is instantaneous.
   */
  #defaultDuration(): I5eActivityDuration | null {
    if (this.type === "attack" && this.ddbParent.documentType === "weapon") {
      return { value: null, units: "inst", special: "" };
    }
    return this.actionData.duration;
  }

  constructor({ type, name, ddbParent, nameIdPrefix = null, nameIdPostfix = null, id = null }: IDDBItemActivity) {
    super({
      type,
      name,
      ddbParent,
      foundryFeature: ddbParent.data,
      nameIdPrefix,
      nameIdPostfix,
      id,
    });

    this.actionData = ddbParent.actionData;

  }

  override _generateConsumption({ targetOverrides = null, consumptionOverride = null, additionalTargets = [], consumeActivity = false }: {
    targetOverrides?: I5eConsumptionTarget[] | null;
    consumptionOverride?: I5eActivityConsumption | null;
    additionalTargets?: I5eConsumptionTarget[] | null;
    consumeActivity?: boolean | null;
  } = {}) {
    if (consumptionOverride) {
      this.data.consumption = consumptionOverride;
      return;
    }
    let targets: I5eConsumptionTarget[] = [];
    const scaling = false;

    // types:
    // "attribute"
    // "hitDice"
    // "material"
    // "itemUses"

    const consumptionType = this.ddbParent.usesOnActivity
      ? "activityUses"
      : "itemUses";

    const isStaff = this.ddbParent.parsingType === "staff";

    if (consumeActivity) {
      targets.push({
        type: "activityUses",
        target: "", // this item
        value: 1,
        scaling: {
          mode: "",
          formula: "",
        },
      });
    } else if ((this.actionData.consumptionTargets?.length ?? 0) > 0) {
      targets = this.actionData.consumptionTargets ?? [];
    } else if (this.actionData.consumptionValue) {
      targets.push({
        type: consumptionType,
        target: "",
        value: this.actionData.consumptionValue,
        scaling: {
          mode: "",
          formula: "",
        },
      });
    } else if (isStaff) {
      // no op
    } else if (DDBItemActivity.hasUsesPool(this.ddbParent.data)) {
      targets.push({
        type: consumptionType,
        target: "",
        value: 1,
        scaling: {
          mode: "",
          formula: "",
        },
      });
    } else if (targetOverrides === null && !additionalTargets?.length && this.data._id) {
      // no uses to spend yet; DDBItem revisits this once the enricher's override may have set some
      this.ddbParent._activitiesAwaitingUses.add(this.data._id);
    }

    if (additionalTargets && additionalTargets.length > 0) targets.push(...additionalTargets);

    this.data.consumption = {
      targets: targetOverrides ?? targets,
      scaling: {
        allowed: scaling,
        max: "",
      },
    };

  }

  override _generateCheck({ checkOverride = null }: { checkOverride?: I5eActivityCheck | null } = {}) {
    if (!("check" in this.data)) return;
    this.data.check = checkOverride ?? {
      associated: this.actionData.associatedToolsOrAbilities,
      ability: this.actionData.ability ?? "",
      dc: {},
    };
  }

  override build({
    activationOverride = null,
    additionalTargets = null,
    attackData = {},
    spellOverride = null,
    chatFlavor = null,
    checkOverride = null,
    consumeActivity = null,
    consumeItem = null,
    consumptionTargetOverrides = null,
    criticalDamage = null,
    criticalThreshold = undefined,
    damageParts = null,
    damageScalingOverride = null,
    data = null,
    ddbMacroOverride = null,
    durationOverride = null,
    generateActivation = true,
    generateAttack = false,
    generateSpell = false,
    generateCheck = false,
    generateConsumption = true,
    generateDamage = false,
    generateDDBMacro = false,
    generateDescription = false,
    generateDuration = true,
    generateEffects = true,
    generateEnchant = false,
    generateHealing = false,
    generateRange = true,
    generateRoll = false,
    generateSave = false,
    generateSummon = false,
    generateTarget = true,
    generateUses = false,
    healingChatFlavor = null,
    healingPart = null,
    img = null,
    includeBaseDamage = true,
    noeffect = false,
    onSave = null,
    rangeOverride = null,
    rollOverride = null,
    saveOverride = null,
    targetOverride = null,
    usesOverride = null,
    consumptionOverride = null,
  }: IDDBItemActivityBuild = {}) {

    if (generateConsumption) {
      this._generateConsumption({
        targetOverrides: consumptionTargetOverrides,
        additionalTargets,
        consumeActivity,
        consumptionOverride,
      });
    }

    if (generateCheck) this._generateCheck({ checkOverride });

    // an unattuned item's magic does not work, but dnd5e hides only its casts; flagged before the build
    // data and the enricher's overrides, which can set it back
    if (this.ddbParent.requiresAttunement && !(this.data.type === "attack" && this.ddbParent.data.type === "weapon")) {
      foundry.utils.setProperty(this.data, "visibility.requireMagic", true);
    }

    // build data that replaces the targets (even with none) states them, so the activity no longer waits
    // for a pool (mergeObject puts a copied array in place); build data can also change the id
    const builtTargets = this.data.consumption?.targets;
    const builtId = this.data._id;

    super.build({
      generateActivation,
      generateAttack,
      generateSpell,
      generateConsumption: false,
      generateCheck: false,
      generateDamage,
      generateDescription: generateDescription || chatFlavor != null,
      generateDuration,
      generateEffects,
      generateHealing,
      generateRange,
      generateSave,
      generateTarget,
      generateDDBMacro,
      generateEnchant,
      generateRoll,
      generateSummon,
      healingChatFlavor,
      generateUses,
      chatFlavor,
      onSave,
      noeffect,
      spellOverride,
      rollOverride,
      targetOverride: targetOverride ?? this.actionData.target,
      checkOverride,
      rangeOverride: rangeOverride ?? this.actionData.range,
      activationOverride: activationOverride ?? this.actionData.activation,
      noManualActivation: true,
      durationOverride: durationOverride ?? this.#defaultDuration(),
      img,
      ddbMacroOverride,
      usesOverride: usesOverride ?? this.actionData.uses,
      additionalTargets,
      consumeActivity,
      consumeItem,
      saveOverride: saveOverride ?? this.actionData.save,
      data,
      attackData: foundry.utils.mergeObject({
        criticalThreshold,
        ability: this.actionData.ability,
        bonus: this.actionData.extraAttackBonus,
        flat: this.actionData.isFlat,
        type: this.actionData.meleeAttack ? "melee" : "ranged",
        classification: this.actionData.spellAttack ? "spell" : "weapon",
      }, attackData),
      includeBaseDamage: includeBaseDamage ?? true,
      criticalDamage,
      damageScalingOverride,
      healingPart: healingPart
        ? healingPart
        : this.ddbParent.healingParts.length > 0
          ? this.ddbParent.healingParts[0]
          : undefined,
      damageParts: damageParts
        ? damageParts
        : ["weapon", "staff"].includes(this.ddbParent.parsingType ?? "")
          ? this.ddbParent.damageParts.slice(1)
          : this.ddbParent.damageParts,
    });

    const awaitingUses = this.ddbParent._activitiesAwaitingUses;
    if (this.data.consumption?.targets !== builtTargets) {
      if (builtId) awaitingUses.delete(builtId);
      if (this.data._id) awaitingUses.delete(this.data._id);
    } else if (builtId && this.data._id && builtId !== this.data._id && awaitingUses.delete(builtId)) {
      awaitingUses.add(this.data._id);
    }

    if (this.data.uses && (!this.data.uses?.max || this.data.uses?.max === "")) {
      this.data.uses.spent = null;
    }

  }

}
