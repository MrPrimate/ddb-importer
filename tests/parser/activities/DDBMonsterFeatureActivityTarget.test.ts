// A monster feature derives ONE target from its whole description and every activity of the
// feature reads it. An eye ray table's Disintegration Ray would otherwise put its "10-foot cube"
// on every ray, and an enricher blanking one activity's template would blank its siblings.

// CharacterFeatureFactory must load first, it initialises the activity/feature class chain.
import "../../../src/parser/features/CharacterFeatureFactory";
import DDBMonsterFeatureActivity from "../../../src/parser/activities/DDBMonsterFeatureActivity";

function makeActivity(): any {
  return Object.assign(Object.create(DDBMonsterFeatureActivity.prototype), {
    name: "Eye Rays",
    data: {},
    actionData: {
      target: {
        template: { count: "", contiguous: false, type: "cube", size: "10", width: "", height: "", units: "ft" },
        affects: { count: "", type: "creature", choice: false, special: "" },
        prompt: true,
        override: false,
      },
    },
  });
}

describe("DDBMonsterFeatureActivity._generateTarget", () => {
  it("copies the feature target rather than sharing it", () => {
    const activity = makeActivity();
    activity._generateTarget();

    expect(activity.data.target).toEqual(activity.actionData.target);
    expect(activity.data.target).not.toBe(activity.actionData.target);
    // an enricher override blanking this activity's template must not reach the feature
    activity.data.target.template.type = "";
    expect(activity.actionData.target.template.type).toBe("cube");
  });

  it("takes a per-section target override over the feature target", () => {
    const activity = makeActivity();
    const override = {
      template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
      affects: { count: "1", type: "creature", choice: false, special: "" },
      prompt: true,
      override: false,
    };
    activity._generateTarget({ targetOverride: override });

    expect(activity.data.target).toEqual(override);
    expect(activity.data.target).not.toBe(override);
  });
});

describe("monster mode activation", () => {
  it("isolates mode conditions and honors the complete activation override", () => {
    const shared: I5eActivityActivation = { type: "action", value: 1, condition: "" };
    const normal = Object.create(DDBMonsterFeatureActivity.prototype) as DDBMonsterFeatureActivity;
    const variant = Object.create(DDBMonsterFeatureActivity.prototype) as DDBMonsterFeatureActivity;
    Object.assign(normal, { data: {}, actionData: { activation: shared } });
    Object.assign(variant, { data: {}, actionData: { activation: shared } });
    normal._generateActivation();
    variant._generateActivation({ activationCondition: "The attack had Advantage" });
    expect(normal.data.activation?.condition).toBe("");
    expect(shared.condition).toBe("");
    expect(variant.data.activation?.condition).toBe("The attack had Advantage");
    const override: I5eActivityActivation = { type: "bonus", value: 1, condition: "Original" };
    variant._generateActivation({ activationOverride: override, activationCondition: "New condition" });
    expect(variant.data.activation).toEqual({ type: "bonus", value: 1, condition: "New condition" });
    expect(override.condition).toBe("Original");
  });
});

describe("monster activity duration", () => {
  // A spellcasting list whose one variant reads "(24-hour duration)" used to stamp 24 hours on
  // every cast beside it: the feature's duration was assigned by reference, so writing one
  // activity's duration wrote them all, and an enricher's own duration was ignored outright.
  it("copies the feature duration rather than sharing it", () => {
    const shared: I5eActivityDuration = { value: "", units: "inst" };
    const first = Object.create(DDBMonsterFeatureActivity.prototype) as DDBMonsterFeatureActivity;
    const second = Object.create(DDBMonsterFeatureActivity.prototype) as DDBMonsterFeatureActivity;
    Object.assign(first, { data: {}, actionData: { duration: shared } });
    Object.assign(second, { data: {}, actionData: { duration: shared } });
    first._generateDuration();
    second._generateDuration();

    expect(first.data.duration).toEqual(shared);
    expect(first.data.duration).not.toBe(shared);
    first.data.duration!.units = "hour";
    expect(second.data.duration?.units).toBe("inst");
    expect(shared.units).toBe("inst");
  });

  it("honors a duration override without touching the feature or the override", () => {
    const shared: I5eActivityDuration = { value: "", units: "inst" };
    const override: I5eActivityDuration = { value: "1", units: "round" };
    const activity = Object.create(DDBMonsterFeatureActivity.prototype) as DDBMonsterFeatureActivity;
    Object.assign(activity, { data: {}, actionData: { duration: shared } });
    activity._generateDuration({ durationOverride: override });

    expect(activity.data.duration).toEqual({ value: "1", units: "round", override: true });
    expect(override).toEqual({ value: "1", units: "round" });
    expect(shared.units).toBe("inst");
  });
});

describe("monster attack type", () => {
  // A "Melee or Ranged" weapon left at "ranged" made AC5e treat every swing as a ranged attack
  // in melee; Default lets dnd5e pick melee, and ranged from the Thrown attack mode.
  function attackType(parent: Record<string, any>): string | undefined {
    const activity = Object.create(DDBMonsterFeatureActivity.prototype) as DDBMonsterFeatureActivity;
    Object.assign(activity, {
      data: {},
      actionData: {},
      ddbParent: { name: "Light Hammer", spellAttack: false, templateType: "weapon", ...parent },
    });
    activity._generateAttack();
    return activity.buildData.attack?.type?.value;
  }

  it("leaves a melee or ranged weapon at the default type", () => {
    expect(attackType({ meleeAttack: true, rangedAttack: true })).toBe("");
  });

  it("keeps single-range weapons explicit", () => {
    expect(attackType({ meleeAttack: true, rangedAttack: false })).toBe("melee");
    expect(attackType({ meleeAttack: false, rangedAttack: true })).toBe("ranged");
  });

  it("keeps melee or ranged feats ranged", () => {
    expect(attackType({ templateType: "feat", meleeAttack: true, rangedAttack: true })).toBe("ranged");
  });
});

describe("DDBMonsterFeatureActivity._generateAttack", () => {
  function attack(strippedHtml: string): any {
    const activity = Object.assign(Object.create(DDBMonsterFeatureActivity.prototype), {
      data: {},
      actionData: { baseAbility: "str", extraAttackBonus: 0 },
      ddbParent: { spellAttack: false, name: "Test Blade", templateType: "weapon", meleeAttack: true, rangedAttack: false, strippedHtml },
    });
    activity._generateAttack();
    return activity.data.attack;
  }

  it("reads the attack's own wider critical range", () => {
    expect(attack("Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (1d8 + 3) slashing damage. This blade scores a critical hit on a roll of 18 or 20.").critical).toEqual({ threshold: 18 });
  });

  it("leaves the threshold to dnd5e when the text names none", () => {
    expect(attack("Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (1d8 + 3) slashing damage.").critical).toEqual({ threshold: undefined });
  });
});
