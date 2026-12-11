// Characterization tests for the enricher activity-override engine:
// _applyActivityDataOverride (the contract enricher consolidation must
// preserve), applyActivityOverride, addDocumentOverride and
// addDocumentAdvancements. These pin CURRENT behavior, oddities included.

// Mutable module-state for the enricher effects barrel mock; the midi branches
// in _applyActivityDataOverride gate on AutoEffects.effectModules().
const effectModulesState = vi.hoisted(() => ({ midiQolInstalled: false, auraeffectsInstalled: false }));

// Heavy companion/summons machinery is irrelevant to the override surface.
vi.mock("../../../src/parser/companions/DDBSummonsManager", () => ({
  default: class {},
}));
vi.mock("../../../src/parser/companions/types/TransformProfiles", () => ({
  resolveTransformProfileUuids: vi.fn(),
}));
vi.mock("../../../src/parser/enrichers/effects/_module", async () => {
  // the real effect builders, for the consumable tracking effect
  const { default: RealAutoEffects } = await vi.importActual<any>("../../../src/parser/enrichers/effects/AutoEffects");
  return {
    AutoEffects: {
      effectModules: () => ({ midiQolInstalled: effectModulesState.midiQolInstalled, auraeffectsInstalled: effectModulesState.auraeffectsInstalled }),
      forceDocumentEffect: (data: any) => data,
      addVision5eStub: (data: any) => data,
      ItemEffect: RealAutoEffects.ItemEffect.bind(RealAutoEffects),
      toEffectDuration: RealAutoEffects.toEffectDuration.bind(RealAutoEffects),
    },
    EnchantmentEffects: {},
    ChangeHelper: {},
    EffectGenerator: {},
  };
});
// Break the load cycle mixin -> parser/lib -> DDBClass -> AdvancementHelper ->
// DDBBasicActivity -> enrichers/_module -> DDBGenericEnricher -> mixin (TDZ).
vi.mock("../../../src/parser/advancements/AdvancementHelper", () => ({
  default: class {},
}));
// The enrichers barrel re-exports every concrete enricher, all of which extend
// the mixin under test; loading it mid-cycle hits the TDZ. Stub every name the
// codebase imports from the barrel with an inert class.
vi.mock("../../../src/parser/enrichers/_module", () => ({
  DDBBackgroundEnricher: class {},
  DDBClassFeatureEnricher: class {},
  DDBFeatEnricher: class {},
  DDBGenericEnricher: class {},
  DDBItemEnricher: class {},
  DDBMonsterFeatureEnricher: class {},
  DDBSpeciesTraitEnricher: class {},
  DDBSpellEnricher: class {},
  Effects: {},
  GenericEnrichers: {},
  mixins: {},
}));

import { resolveTransformProfileUuids } from "../../../src/parser/companions/types/TransformProfiles";
import DDBEnricherFactoryMixin from "../../../src/parser/enrichers/mixins/DDBEnricherFactoryMixin";
import { setMockSettings } from "../../_setup/foundryMocks";

beforeEach(() => setMockSettings({ "enable-ddb-macro-region-behaviors": true }));

afterEach(() => {
  effectModulesState.midiQolInstalled = false;
  effectModulesState.auraeffectsInstalled = false;
  vi.mocked(resolveTransformProfileUuids).mockClear();
});

class TestEnricher extends DDBEnricherFactoryMixin<string> {

  ENRICHERS: Record<string, any> = {};

  FALLBACK_ENRICHERS: Record<string, any> = {};

}

function makeDocument(fields: Record<string, any> = {}): any {
  return {
    _id: "docid1234567890",
    name: "Test Feature",
    flags: { ddbimporter: {} },
    system: {
      description: { value: "Base description.", chat: "" },
    },
    ...fields,
  };
}

function makeEnricher(fields: Record<string, any> = {}): any {
  const enricher: any = new TestEnricher();
  Object.assign(enricher, {
    name: "Test Feature",
    is2014: false,
    is2024: true,
    isCustomAction: false,
    loadedEnricher: null,
    manager: null,
    ddbParser: {},
    document: makeDocument(),
  }, fields);
  return enricher;
}

// Plain object shaped like dnd5e activity data; only the paths the override
// engine touches need to exist.
function makeActivity(overrides: Record<string, any> = {}): any {
  const base: any = {
    _id: "activityAbc12345",
    type: "utility",
    activation: { type: "action", value: 1, condition: "" },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    damage: { parts: [] },
    range: { value: null, units: "", special: "" },
    target: {
      template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
      affects: { count: "", type: "", choice: false, special: "" },
      prompt: true,
    },
    uses: { spent: 0, max: "" },
  };
  return foundry.utils.mergeObject(base, overrides);
}

// =============================================================================
// _applyActivityDataOverride
// =============================================================================
describe("DDBEnricherFactoryMixin._applyActivityDataOverride", () => {
  it("passes an activity through untouched for an empty override", async () => {
    const e = makeEnricher();
    const activity = makeActivity();
    const before = foundry.utils.deepClone(activity);
    const result = await e._applyActivityDataOverride(activity, {});
    expect(result).toBe(activity);
    expect(result).toEqual(before);
  });

  it.each([
    [true, true, true], [true, false, false], [false, true, false], [false, false, false],
  ])("filters DDB imports with master=%s and add=%s, leaving native behaviors (emit=%s)", async (master, add, emit) => {
    setMockSettings({ "enable-ddb-macro-region-behaviors": master, "add-ddb-macro-region-behaviors": add });
    const e = makeEnricher();
    const behaviors = [
      { _id: "a", type: "difficultTerrain", config: { types: [] } },
      { _id: "b", type: "ddbMacro", config: { function: "useActivity", events: ["tokenEnter"], args: {} } },
    ];

    const activity = makeActivity();
    await e._applyActivityDataOverride(activity, { data: { behaviors: foundry.utils.deepClone(behaviors) } });
    expect(activity.behaviors.map((b: any) => b.type)).toEqual(emit ? ["difficultTerrain", "ddbMacro"] : ["difficultTerrain"]);
  });

  it("evaluates and strips auraeffects gates on behaviors", async () => {
    const e = makeEnricher();
    const behaviors = [
      { _id: "a", type: "applyActiveEffect", ddbimporter: { auraeffectsNever: true }, config: { effects: ["X"] } },
      { _id: "b", type: "applyActiveEffect", ddbimporter: { auraeffectsOnly: true }, config: { effects: ["Y"] } },
    ];

    // the effects barrel mock reports no auraeffects module
    const activity = makeActivity();
    await e._applyActivityDataOverride(activity, { data: { behaviors: foundry.utils.deepClone(behaviors) } });
    expect(activity.behaviors.map((b: any) => b._id)).toEqual(["a"]);
    expect(activity.behaviors[0].ddbimporter).toBeUndefined();

    effectModulesState.auraeffectsInstalled = true;
    const withModule = makeActivity();
    await e._applyActivityDataOverride(withModule, { data: { behaviors: foundry.utils.deepClone(behaviors) } });
    expect(withModule.behaviors.map((b: any) => b._id)).toEqual(["b"]);
  });

  it("sets the region display from a profile id or a profile with overrides, replacing any merged one", async () => {
    const e = makeEnricher();
    const terrain = { _id: "a", type: "difficultTerrain", config: { types: [] } };
    const merged = { _id: "b", type: "ddbDisplay", config: { profile: "minimal" } };

    const byId = makeActivity();
    await e._applyActivityDataOverride(byId, {
      display: "status-restrained",
      data: { behaviors: foundry.utils.deepClone([terrain, merged]) },
    });
    expect(byId.behaviors.map((b: any) => b.type)).toEqual(["difficultTerrain", "ddbDisplay"]);
    expect(byId.behaviors[1].config).toMatchObject({ profile: "status-restrained", color: null });

    const tuned = makeActivity();
    await e._applyActivityDataOverride(tuned, { display: { profile: "damage-fire", color: "#ff0000", border: false } });
    expect(tuned.behaviors).toHaveLength(1);
    expect(tuned.behaviors[0].config).toMatchObject({ profile: "damage-fire", color: "#ff0000", border: "none" });

    setMockSettings({ "enable-region-display-profiles": false });
    const off = makeActivity();
    await e._applyActivityDataOverride(off, { display: "status-restrained" });
    expect(off.behaviors).toBeUndefined();
  });

  it("applies name and id overrides", async () => {
    const e = makeEnricher();
    const activity = makeActivity();
    await e._applyActivityDataOverride(activity, { name: "Renamed", id: "newIdAbcdef12345" });
    expect(activity.name).toBe("Renamed");
    expect(activity._id).toBe("newIdAbcdef12345");
  });

  describe("activity snippets", () => {
    function withActions(actions: IDDBAction[]) {
      const getActions = vi.fn().mockReturnValue(actions);
      const enricher = makeEnricher({
        ddbParser: {
          originalName: "Test Feature",
          type: "class",
          ddbData: {
            character: {
              options: { race: [], class: [], feat: [] },
            },
          },
          rawCharacter: {
            type: "character",
            flags: { ddbimporter: { dndbeyond: { templateStrings: [] } } },
          },
          ddbCharacter: {
            _characterFeatureFactory: { getActions },
          },
        },
      });
      return { enricher, getActions };
    }

    function action(fields: Partial<IDDBAction> = {}): IDDBAction {
      return {
        id: 1,
        name: "Matched Action",
        description: "The action description.",
        snippet: "The action snippet.",
        entityTypeId: 1,
        actionType: 1,
        attackTypeRange: null,
        attackSubtype: null,
        dice: null,
        value: null,
        damageTypeId: null,
        isMartialArts: false,
        isProficient: true,
        displayAsAttack: false,
        abilityModifierStatId: null,
        saveStatId: null,
        fixedSaveDc: null,
        fixedToHit: null,
        saveFailDescription: null,
        saveSuccessDescription: null,
        onMissDescription: null,
        numberOfTargets: null,
        spellRangeType: null,
        ammunition: null,
        componentId: 1,
        componentTypeId: 1,
        activation: { activationTime: 1, activationType: 1 },
        range: {
          range: null,
          longRange: null,
          aoeType: null,
          aoeSize: null,
          hasAoeSpecialDescription: false,
          minimumRange: null,
        },
        limitedUse: null,
        ...fields,
      };
    }

    it("keeps useActivitySnippet inert while the setting is disabled", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": false });
      const { enricher, getActions } = withActions([action()]);
      const activity = makeActivity({ description: { value: "Existing activity text." } });

      await enricher._applyActivityDataOverride(activity, {
        useActivitySnippet: { name: "Matched Action", type: "class" },
      });

      expect(getActions).not.toHaveBeenCalled();
      expect(activity.description.value).toBe("Existing activity text.");
    });

    it("uses the shared action lookup and prefers its snippet", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const { enricher, getActions } = withActions([action({
        snippet: "The action snippet has {{fixedvalue:7}} parts.",
      })]);
      const activity = makeActivity();

      await enricher._applyActivityDataOverride(activity, {
        useActivitySnippet: { name: "Matched Action", type: "class" },
      });

      expect(getActions).toHaveBeenCalledWith({ name: "Matched Action", type: "class" });
      expect(activity.description.value).toBe("<p>The action snippet has [[7]] parts.</p>");
    });

    it("falls back to the matched action description", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const { enricher } = withActions([action({
        snippet: null,
        description: "The action description has {{fixedvalue:3}} parts.",
      })]);
      const activity = makeActivity();

      await enricher._applyActivityDataOverride(activity, {
        useActivitySnippet: { name: "Matched Action", type: "class" },
      });

      expect(activity.description.value).toBe("<p>The action description has [[3]] parts.</p>");
    });

    it("leaves the activity unchanged when the action is missing", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const { enricher } = withActions([]);
      const activity = makeActivity({ description: { value: "Existing activity text." } });

      await enricher._applyActivityDataOverride(activity, {
        useActivitySnippet: { name: "Missing Action", type: "feat" },
      });

      expect(activity.description.value).toBe("Existing activity text.");
    });

    it("derives the lookup from the activity name and parser type for the true shorthand", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const { enricher, getActions } = withActions([action()]);
      const activity = makeActivity();

      await enricher._applyActivityDataOverride(activity, {
        name: "Matched Action",
        useActivitySnippet: true,
      });

      expect(getActions).toHaveBeenCalledWith({ name: "Matched Action", type: "class" });
      expect(activity.description.value).toBe("<p>The action snippet.</p>");
    });

    it("derives the parser type for a name-only lookup", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const { enricher, getActions } = withActions([action()]);
      const activity = makeActivity({ name: "Some Other Name" });

      await enricher._applyActivityDataOverride(activity, {
        useActivitySnippet: { name: "Matched Action" },
      });

      expect(getActions).toHaveBeenCalledWith({ name: "Matched Action", type: "class" });
      expect(activity.description.value).toBe("<p>The action snippet.</p>");
    });

    it("lets explicit data override the selected action snippet while retaining chat flavor", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const { enricher } = withActions([action()]);
      const activity = makeActivity({ description: { chatFlavor: "Trigger text" } });

      await enricher._applyActivityDataOverride(activity, {
        useActivitySnippet: { name: "Matched Action", type: "class" },
        data: { description: { value: "Explicit activity instructions." } },
      });

      expect(activity.description).toEqual({
        chatFlavor: "Trigger text",
        value: "Explicit activity instructions.",
      });
    });

    it("narrows an inherited feature snippet to the activity-named description section", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const description = [
        "<p><strong>Replenishing Meal.</strong> As part of a Short Rest, prepare food for",
        "{{fixedvalue:4}} + your Proficiency Bonus creatures. A creature that spends Hit Dice",
        "regains an extra 1d8 HP.</p>",
        "<p><strong>Bolstering Treats.</strong> Prepare special treats.</p>",
      ].join(" ");
      const enricher = makeEnricher({
        ddbParser: {
          originalName: "Chef",
          isAction: false,
          ddbDefinition: { name: "Chef", snippet: "The complete Chef ability.", description },
          ddbData: { character: { options: { race: [], class: [], feat: [] } } },
          rawCharacter: {
            type: "character",
            flags: { ddbimporter: { dndbeyond: { templateStrings: [] } } },
          },
        },
      });
      const activity = makeActivity({
        name: "Replenishing Meal",
        description: { value: "The complete Chef ability." },
      });

      await enricher._applyActivityDataOverride(activity, {});

      expect(activity.description.value).toBe([
        "<p>As part of a Short Rest, prepare food for [[4]] + your Proficiency Bonus creatures.",
        "A creature that spends Hit Dice regains an extra 1d8 HP.</p>",
      ].join(" "));
    });

    // DDB snippets are inline html whose paragraph breaks are literal blank lines, so a
    // snippet section is reachable and is shorter than the description's equivalent.
    const CHEF_SNIPPET = [
      "You have taken up cooking as a hobby.",
      "<strong>Ability Score Increase.</strong> Increase your Con. or Wis. by 1.",
      "<strong>Bolstering Treats.</strong> Cook {{fixedvalue:2}} special treats.",
    ].join("\r\n\r\n");

    function makeChefEnricher() {
      return makeEnricher({
        ddbParser: {
          originalName: "Chef",
          isAction: false,
          ddbDefinition: { name: "Chef", snippet: CHEF_SNIPPET, description: "<p>The full Chef rules.</p>" },
          ddbData: { character: { options: { race: [], class: [], feat: [] } } },
          rawCharacter: {
            type: "character",
            flags: { ddbimporter: { dndbeyond: { templateStrings: [] } } },
          },
        },
      });
    }

    it("narrows an inherited snippet to a section whose label the activity name contains", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const activity = makeActivity({
        name: "Create Bolstering Treats",
        description: { value: CHEF_SNIPPET },
      });

      await makeChefEnricher()._applyActivityDataOverride(activity, {});

      expect(activity.description.value).toBe("<p>Cook [[2]] special treats.</p>");
    });

    it("uses an explicitly named section for an activity named nothing like it", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const activity = makeActivity({ name: "Eat Treat", description: { value: CHEF_SNIPPET } });

      await makeChefEnricher()._applyActivityDataOverride(activity, {
        useActivitySnippet: { section: "Bolstering Treats" },
      });

      expect(activity.description.value).toBe("<p>Cook [[2]] special treats.</p>");
    });

    it("leaves the inherited text alone when a named section is missing", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const activity = makeActivity({ name: "Eat Treat", description: { value: CHEF_SNIPPET } });

      await makeChefEnricher()._applyActivityDataOverride(activity, {
        useActivitySnippet: { section: "Replenishing Meal" },
      });

      expect(activity.description.value).toBe(CHEF_SNIPPET);
    });

    function makeLaterFeatureEnricher(classFeatures: any[]) {
      return makeEnricher({
        ddbParser: {
          originalName: "Chef",
          isAction: false,
          ddbDefinition: { name: "Chef", snippet: CHEF_SNIPPET, description: "<p>The full Chef rules.</p>" },
          ddbData: {
            character: {
              options: { race: [], class: [], feat: [] },
              classes: [{ level: 15, definition: { name: "Cook" }, classFeatures }],
            },
          },
          rawCharacter: {
            type: "character",
            flags: { ddbimporter: { dndbeyond: { templateStrings: [] } } },
          },
        },
      });
    }

    it("reads a named section from another class feature", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const activity = makeActivity({ name: "Feast", description: { value: CHEF_SNIPPET } });
      const enricher = makeLaterFeatureEnricher([{
        definition: {
          name: "Master Chef",
          requiredLevel: 15,
          snippet: null,
          description: [
            "<p><strong><em>Baker.</em></strong> Bake {{fixedvalue:3}} loaves.</p>",
            "<p><strong><em>Feast.</em></strong> Serve a feast.</p>",
          ].join(""),
        },
      }]);

      await enricher._applyActivityDataOverride(activity, {
        useActivitySnippet: { feature: "Master Chef", section: "Baker" },
      });

      expect(activity.description.value).toBe("<p>Bake [[3]] loaves.</p>");
    });

    it("leaves the inherited text alone when the other class feature is not reached", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const activity = makeActivity({ name: "Feast", description: { value: CHEF_SNIPPET } });
      const enricher = makeLaterFeatureEnricher([{
        definition: {
          name: "Master Chef",
          requiredLevel: 17,
          snippet: null,
          description: "<p><strong><em>Baker.</em></strong> Bake loaves.</p>",
        },
      }]);

      await enricher._applyActivityDataOverride(activity, {
        useActivitySnippet: { feature: "Master Chef", section: "Baker" },
      });

      expect(activity.description.value).toBe(CHEF_SNIPPET);
    });

    it("does not replace an activity-builder description with an extracted section", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const enricher = makeEnricher({
        ddbParser: {
          originalName: "Test Feature",
          isAction: false,
          ddbDefinition: {
            name: "Test Feature",
            snippet: "Parent snippet.",
            description: "<p><strong>Use Feature.</strong> Extracted rules.</p>",
          },
          ddbData: { character: { options: { race: [], class: [], feat: [] } } },
          rawCharacter: {
            type: "character",
            flags: { ddbimporter: { dndbeyond: { templateStrings: [] } } },
          },
        },
      });
      const activity = makeActivity({
        name: "Use Feature",
        description: { value: "Explicit activity-builder rules." },
      });

      await enricher._applyActivityDataOverride(activity, {});

      expect(activity.description.value).toBe("Explicit activity-builder rules.");
    });

    // A race trait that is also a DDB action (Fey Step) ships as the ACTION document, so
    // narrowing has to work there too - it is only the activity representing the action
    // itself that must keep the action's own snippet.
    const FEY_STEP_DESCRIPTION = [
      "<p>As a bonus action, you can magically teleport up to 30 feet.</p>",
      "<p><strong>Autumn.</strong> Up to two creatures must succeed on a save or be charmed.</p>",
      "<p><strong>Summer.</strong> Each creature takes {{fixedvalue:1}} fire damage.</p>",
    ].join("\r\n");
    const FEY_STEP_SNIPPET = "As a bonus action, you can teleport up to 30 ft.";

    function makeFeyStepEnricher() {
      return makeEnricher({
        ddbParser: {
          originalName: "Fey Step",
          isAction: true,
          ddbDefinition: { name: "Fey Step", snippet: FEY_STEP_SNIPPET, description: FEY_STEP_DESCRIPTION },
          ddbData: { character: { options: { race: [], class: [], feat: [] } } },
          rawCharacter: {
            type: "character",
            flags: { ddbimporter: { dndbeyond: { templateStrings: [] } } },
          },
        },
      });
    }

    it("narrows a secondary activity of an action document to its own section", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const activity = makeActivity({ name: "Autumn (Save)", description: { value: FEY_STEP_SNIPPET } });

      await makeFeyStepEnricher()._applyActivityDataOverride(activity, {});

      expect(activity.description.value)
        .toBe("<p>Up to two creatures must succeed on a save or be charmed.</p>");
    });

    it("keeps the action snippet on the activity that represents the action itself", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const activity = makeActivity({ name: "Fey Step (Teleport)", description: { value: FEY_STEP_SNIPPET } });

      await makeFeyStepEnricher()._applyActivityDataOverride(activity, {});

      expect(activity.description.value).toBe(FEY_STEP_SNIPPET);
    });

    it("does not use the section fallback for action-derived activities", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const enricher = makeEnricher({
        ddbParser: {
          originalName: "Use Feature",
          isAction: true,
          ddbDefinition: {
            name: "Use Feature",
            snippet: "Unique action snippet.",
            description: "<p><strong>Use Feature.</strong> Extracted feature rules.</p>",
          },
          rawCharacter: { type: "character" },
        },
      });
      const activity = makeActivity({
        name: "Use Feature",
        description: { value: "Unique action snippet." },
      });

      await enricher._applyActivityDataOverride(activity, {});

      expect(activity.description.value).toBe("Unique action snippet.");
    });

    it("checks synthesized additional activities even when they have no overrides", async () => {
      setMockSettings({ "add-ddb-snippets-to-activities": true });
      const data = makeDocument({ system: { activities: {}, description: { value: "Feature rules." } } });
      const ddbParser: any = {
        data,
        originalName: "Test Feature",
        isAction: false,
        ddbDefinition: {
          name: "Test Feature",
          snippet: "Complete feature snippet.",
          description: [
            "<p><strong>Primary Activity.</strong> Primary rules.</p>",
            "<p><strong>Additional Activity.</strong> Additional rules.</p>",
          ].join(""),
        },
        rawCharacter: { type: "character" },
      };
      class ActivityGenerator {
        data: any;

        constructor({ name }: { name: string }) {
          this.data = makeActivity({
            _id: "additionalAct123",
            name,
            description: { value: "Complete feature snippet." },
          });
        }

        build(): void {}
      }
      const enricher = makeEnricher({
        activityGenerator: ActivityGenerator,
        ddbParser,
        document: data,
        loadedEnricher: {
          additionalActivities: [{
            init: { name: "Additional Activity", type: "utility" },
            build: {},
          }],
        },
      });

      await enricher._addActivityHintAdditionalActivities(ddbParser);

      expect(data.system.activities.additionalAct123.description.value).toBe("<p>Additional rules.</p>");
    });
  });

  describe("parent overrides", () => {
    it("merges a parent whose lookupName matches the document", async () => {
      const e = makeEnricher();
      foundry.utils.setProperty(e.document, "flags.ddbimporter.dndbeyond.lookupName", "Eldritch Cannon");
      const activity = makeActivity({ activation: { type: "action", value: 3, condition: "old" } });
      await e._applyActivityDataOverride(activity, {
        name: "Base Name",
        parent: [
          { lookupName: "Eldritch Cannon", activationType: "bonus", name: "Parent Name" },
          { lookupName: "Other Thing", activationType: "reaction" },
        ],
      });
      expect(activity.activation).toEqual({ type: "bonus", value: 3, condition: "old" });
      // Oddity pinned: name/id are applied BEFORE the parent merge, so a
      // parent-supplied name never reaches the activity.
      expect(activity.name).toBe("Base Name");
    });

    it("ignores parents whose lookupName does not match", async () => {
      const e = makeEnricher();
      foundry.utils.setProperty(e.document, "flags.ddbimporter.dndbeyond.lookupName", "Something Else");
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, {
        parent: [{ lookupName: "Eldritch Cannon", activationType: "bonus" }],
      });
      expect(activity.activation).toEqual({ type: "action", value: 1, condition: "" });
    });
  });

  describe("consumption overrides", () => {
    it("clears consumption targets with noConsumeTargets", async () => {
      const e = makeEnricher();
      const activity = makeActivity({ consumption: { targets: [{ type: "itemUses" }] } });
      await e._applyActivityDataOverride(activity, { noConsumeTargets: true });
      expect(activity.consumption.targets).toEqual([]);
    });

    it("records noConsumeTargets activities so post-import pool links skip them", async () => {
      const e = makeEnricher();
      await e._applyActivityDataOverride(makeActivity(), { noConsumeTargets: true });
      await e._applyActivityDataOverride(makeActivity({ _id: "activityDef67890" }), { noConsumeTargets: true });
      await e._applyActivityDataOverride(makeActivity(), { noConsumeTargets: true });
      expect(foundry.utils.getProperty(e.document, "flags.ddbimporter.ignoredConsumptionActivityIds"))
        .toEqual(["activityAbc12345", "activityDef67890"]);
    });

    it("does not record a noConsumeTargets activity that adds its own cost", async () => {
      const e = makeEnricher();
      await e._applyActivityDataOverride(makeActivity(), { noConsumeTargets: true, addItemConsume: true });
      expect(foundry.utils.getProperty(e.document, "flags.ddbimporter.ignoredConsumptionActivityIds")).toBeUndefined();
    });

    it("records an id-less noConsumeTargets activity by name", async () => {
      const e = makeEnricher();
      await e._applyActivityDataOverride(makeActivity({ _id: null, name: "Eat Food" }), { noConsumeTargets: true });
      expect(foundry.utils.getProperty(e.document, "flags.ddbimporter.ignoredConsumptionActivities")).toEqual(["Eat Food"]);
    });

    it("addItemConsume REPLACES existing targets with a default itemUses target", async () => {
      const e = makeEnricher();
      const activity = makeActivity({ consumption: { targets: [{ type: "spellSlots" }] } });
      await e._applyActivityDataOverride(activity, { addItemConsume: true });
      expect(activity.consumption.targets).toEqual([{
        type: "itemUses",
        target: "",
        value: "1",
        scaling: { mode: "", formula: "" },
      }]);
      expect(foundry.utils.getProperty(e.document, "flags.ddbimporter.replaceActivityUses")).toBeUndefined();
    });

    it("addItemConsume honours target/value/scaling hints and flags replaceActivityUses", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, {
        addItemConsume: true,
        itemConsumeTargetName: "Wand of Winter",
        itemConsumeValue: "2",
        addScalingMode: "amount",
        addScalingFormula: "1",
      });
      expect(activity.consumption.targets).toEqual([{
        type: "itemUses",
        target: "Wand of Winter",
        value: "2",
        scaling: { mode: "amount", formula: "1" },
      }]);
      expect(foundry.utils.getProperty(e.document, "flags.ddbimporter.replaceActivityUses")).toBe(true);
    });

    it("addActivityConsume APPENDS an activityUses target", async () => {
      const e = makeEnricher();
      const activity = makeActivity({ consumption: { targets: [{ type: "itemUses", target: "x" }] } });
      await e._applyActivityDataOverride(activity, {
        addActivityConsume: true,
        activityConsumeValue: "3",
        addActivityScalingMode: "amount",
        addActivityScalingFormula: "2",
      });
      expect(activity.consumption.targets).toEqual([
        { type: "itemUses", target: "x" },
        { type: "activityUses", target: "", value: "3", scaling: { mode: "amount", formula: "2" } },
      ]);
    });

    it("addSpellSlotConsume APPENDS a spellSlots target with defaults", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, { addSpellSlotConsume: true });
      expect(activity.consumption.targets).toEqual([
        { type: "spellSlots", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
    });

    it("appends additionalConsumptionTargets after generated ones", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      const extra = { type: "material", target: "ammo", value: "1", scaling: { mode: "", formula: "" } };
      await e._applyActivityDataOverride(activity, {
        addItemConsume: true,
        additionalConsumptionTargets: [extra],
      });
      expect(activity.consumption.targets).toHaveLength(2);
      expect(activity.consumption.targets[1]).toEqual(extra);
    });

    it("sets consumption scaling from addConsumptionScalingMax", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, { addConsumptionScalingMax: "3" });
      expect(activity.consumption.scaling).toEqual({ allowed: true, max: "3" });
    });

    it("disables spell slot consumption for removeSpellSlotConsume and noSpellslot", async () => {
      const e = makeEnricher();
      const a1 = makeActivity();
      await e._applyActivityDataOverride(a1, { removeSpellSlotConsume: true });
      expect(a1.consumption.spellSlot).toBe(false);

      const a2 = makeActivity();
      await e._applyActivityDataOverride(a2, { noSpellslot: true });
      expect(a2.consumption.spellSlot).toBe(false);
    });
  });

  describe("target and range overrides", () => {
    it("targetSelf sets the affects type only", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, { targetSelf: true });
      expect(activity.target.affects.type).toBe("self");
      expect(activity.target.prompt).toBe(true);
    });

    it("targetType updates existing affects in place and keeps a set range", async () => {
      const e = makeEnricher();
      const activity = makeActivity({ range: { value: 30, units: "ft", special: "" } });
      await e._applyActivityDataOverride(activity, {
        targetType: "ally",
        targetCount: "2",
        targetChoice: true,
      });
      expect(activity.target.affects).toEqual({ count: "2", type: "ally", choice: true, special: "" });
      // template untouched
      expect(activity.target.template.units).toBe("ft");
      // range untouched because units were already set
      expect(activity.range).toEqual({ value: 30, units: "ft", special: "" });
    });

    it("targetType replaces the whole target when no affects exist and defaults empty range to self", async () => {
      const e = makeEnricher();
      const activity: any = {
        _id: "activityAbc12345",
        type: "utility",
        range: { value: null, units: "", special: "" },
      };
      await e._applyActivityDataOverride(activity, { targetType: "creature" });
      expect(activity.target).toEqual({
        template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        affects: { count: "", type: "creature", choice: false, special: "" },
        prompt: true,
      });
      expect(activity.range).toEqual({ value: null, units: "self", special: "" });
    });

    it("rangeType replaces the whole range object", async () => {
      const e = makeEnricher();
      const activity = makeActivity({ range: { value: 5, units: "spec", special: "existing" } });
      await e._applyActivityDataOverride(activity, { rangeType: "ft", rangeValue: 60 });
      expect(activity.range).toEqual({ value: 60, units: "ft", special: "" });
    });

    it("rangeSelf forces a self range that a weapon's or spell's range cannot replace", async () => {
      const e = makeEnricher();
      const activity = makeActivity({ range: { value: 30, units: "ft", special: "" } });
      await e._applyActivityDataOverride(activity, { rangeSelf: true });
      expect(activity.range).toEqual({ value: null, units: "self", special: "", override: true });
    });

    it("targetType's fallback self range stays replaceable by the item's range", async () => {
      const e = makeEnricher();
      const activity = makeActivity({ range: { value: null, units: "", special: "" } });
      await e._applyActivityDataOverride(activity, { targetType: "creature" });
      expect(activity.range).toEqual({ value: null, units: "self", special: "" });
    });

    it("noTemplate resets the template and disables the prompt", async () => {
      const e = makeEnricher();
      const activity = makeActivity({
        target: { template: { count: "1", type: "radius", size: "20", units: "ft" } },
      });
      await e._applyActivityDataOverride(activity, { noTemplate: true });
      expect(activity.target.template).toEqual({
        count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft",
      });
      expect(activity.target.prompt).toBe(false);
    });

    it("sets the override booleans for template, target, range and activation", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, {
        overrideTemplate: true,
        overrideRange: true,
        overrideActivation: true,
      });
      expect(activity.target.override).toBe(true);
      expect(activity.range.override).toBe(true);
      expect(activity.activation.override).toBe(true);

      const viaTarget = makeActivity();
      await e._applyActivityDataOverride(viaTarget, { overrideTarget: true });
      expect(viaTarget.target.override).toBe(true);
    });
  });

  describe("targets on spell and cast activities", () => {
    const spellTarget = () => ({
      template: { count: "", contiguous: false, type: "sphere", size: "20", width: "", height: "", units: "ft" },
      affects: { count: "1", type: "creature", choice: false, special: "" },
    });
    const spellEnricher = () => makeEnricher({
      document: makeDocument({ type: "spell", system: { description: { value: "", chat: "" }, target: spellTarget() } }),
    });

    it("targetType of another type owns the target with the hint's affects and the spell's template", async () => {
      const activity = makeActivity();
      await spellEnricher()._applyActivityDataOverride(activity, { targetType: "self" });
      expect(activity.target.override).toBe(true);
      expect(activity.target.affects).toEqual({ count: "", type: "self", choice: false, special: "" });
      expect(activity.target.template).toEqual(spellTarget().template);
    });

    it("targetType of the spell's own type keeps the spell's count", async () => {
      const activity = makeActivity();
      await spellEnricher()._applyActivityDataOverride(activity, { targetType: "creature" });
      expect(activity.target.affects).toEqual(spellTarget().affects);
      expect(activity.target.override).toBe(true);
    });

    it("targetType on an activity without affects keeps the ownership and the spell's template", async () => {
      const activity: any = { _id: "activityAbc12345", type: "utility", range: { value: null, units: "", special: "" } };
      await spellEnricher()._applyActivityDataOverride(activity, { targetType: "ally" });
      expect(activity.target.override).toBe(true);
      expect(activity.target.affects.type).toBe("ally");
      expect(activity.target.template).toEqual(spellTarget().template);
    });

    it("a data target without override patches over the spell's sections", async () => {
      const activity = makeActivity();
      await spellEnricher()._applyActivityDataOverride(activity, {
        data: { target: { affects: { count: "2" }, template: { type: "wall", size: "60" } } },
      });
      expect(activity.target.override).toBe(true);
      expect(activity.target.affects).toEqual({ count: "2", type: "creature", choice: false, special: "" });
      // a template of another type does not carry the spell's sphere fields
      expect(activity.target.template).toEqual({
        count: "", contiguous: false, type: "wall", size: "60", width: "", height: "", units: "ft",
      });
    });

    it("a data target stating its override, or overrideTarget, is left as the enricher built it", async () => {
      const stated = makeActivity();
      await spellEnricher()._applyActivityDataOverride(stated, {
        targetType: "self",
        data: { target: { affects: { type: "self" }, override: true } },
      });
      expect(stated.target.template.type).toBe("");

      const flagged = makeActivity();
      await spellEnricher()._applyActivityDataOverride(flagged, { targetType: "creature", overrideTarget: true });
      expect(flagged.target.template.type).toBe("");
      expect(flagged.target.affects.count).toBe("");
    });

    it("targetType on a cast activity owns the target over the cast spell's", async () => {
      const activity = makeActivity({ type: "cast" });
      await makeEnricher()._applyActivityDataOverride(activity, { targetType: "self" });
      expect(activity.target.override).toBe(true);
      expect(activity.target.affects.type).toBe("self");
    });

    it("targetType on other documents sets no override", async () => {
      const activity = makeActivity();
      await makeEnricher()._applyActivityDataOverride(activity, { targetType: "self" });
      expect(activity.target.override).toBeUndefined();
    });
  });

  describe("activation overrides", () => {
    it("activationType rebuilds activation, preserving existing value and condition", async () => {
      const e = makeEnricher();
      const activity = makeActivity({ activation: { type: "action", value: 3, condition: "old" } });
      await e._applyActivityDataOverride(activity, { activationType: "reaction" });
      expect(activity.activation).toEqual({ type: "reaction", value: 3, condition: "old" });
    });

    it("activationType uses supplied value and condition when given", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, {
        activationType: "bonus",
        activationValue: 2,
        activationCondition: "when raging",
      });
      expect(activity.activation).toEqual({ type: "bonus", value: 2, condition: "when raging" });
    });

    it("activationType on a spell activity owns the activation, so dnd5e keeps it over the casting time", async () => {
      const e = makeEnricher({ document: makeDocument({ type: "spell" }) });
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, { activationType: "bonus" });
      expect(activity.activation).toEqual({ type: "bonus", value: 1, condition: "", override: true });
    });

    it("activationType on a cast activity owns the activation over the cast spell's", async () => {
      const e = makeEnricher();
      const activity = makeActivity({ type: "cast" });
      await e._applyActivityDataOverride(activity, { activationType: "reaction" });
      expect(activity.activation).toEqual({ type: "reaction", value: 1, condition: "", override: true });
    });

    it("a condition alone on a spell activity owns the spell's activation with the condition", async () => {
      const e = makeEnricher({
        document: makeDocument({
          type: "spell",
          system: { description: { value: "", chat: "" }, activation: { type: "minute", value: 1, condition: "" } },
        }),
      });
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, { activationCondition: "Designated creatures do not set it off" });
      expect(activity.activation).toEqual({
        type: "minute", value: 1, condition: "Designated creatures do not set it off", override: true,
      });
    });

    it("a condition alone on a spell activity that owns its activation keeps it", async () => {
      const e = makeEnricher({ document: makeDocument({ type: "spell" }) });
      const activity = makeActivity({ activation: { type: "bonus", value: 1, condition: "", override: true } });
      await e._applyActivityDataOverride(activity, { activationCondition: "On a hit" });
      expect(activity.activation).toEqual({ type: "bonus", value: 1, condition: "On a hit", override: true });
    });

    it("applies activationValue and activationCondition without a type change", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, { activationValue: 4, activationCondition: "on hit" });
      expect(activity.activation).toEqual({ type: "action", value: 4, condition: "on hit" });
    });
  });

  describe("midi reaction overrides", () => {
    it("does nothing when midi-qol is not installed", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, { midiManualReaction: true, midiUseCondition: "1 == 1" });
      expect(activity.useConditionText).toBeUndefined();
    });

    it("sets useConditionText per reaction hint when midi-qol is installed", async () => {
      effectModulesState.midiQolInstalled = true;
      const e = makeEnricher();
      const cases: [Record<string, any>, string][] = [
        [{ midiManualReaction: true }, "false"],
        [{ midiDamageReaction: true }, "reaction == 'isDamaged'"],
        [{ midiHealingReaction: true }, "reaction == 'isHealed'"],
        [{ midiSaveReaction: true }, "reaction == 'isSaveFail'"],
        [{ midiUseCondition: "workflow.foo" }, "workflow.foo"],
      ];
      for (const [override, expected] of cases) {
        const activity = makeActivity();
        await e._applyActivityDataOverride(activity, override);
        expect(activity.useConditionText, JSON.stringify(override)).toBe(expected);
      }
    });
  });

  describe("attack and damage overrides", () => {
    it("flatAttack sets a flat attack bonus, including falsy values", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, { flatAttack: "0" });
      expect(activity.attack).toEqual({ bonus: "0", flat: true });
    });

    it("removeDamageParts clears then damageParts re-adds in the same pass", async () => {
      const e = makeEnricher();
      const activity = makeActivity({ damage: { parts: [{ number: 1, denomination: 6, types: ["fire"] }] } });
      const newPart = { number: 2, denomination: 8, types: ["cold"] };
      await e._applyActivityDataOverride(activity, { removeDamageParts: true, damageParts: [newPart] });
      expect(activity.damage.parts).toEqual([newPart]);
    });

    it("damageParts concatenates onto existing parts", async () => {
      const e = makeEnricher();
      const existing = { number: 1, denomination: 4, types: ["acid"] };
      const added = { number: 1, denomination: 10, types: ["radiant"] };
      const activity = makeActivity({ damage: { parts: [existing] } });
      await e._applyActivityDataOverride(activity, { damageParts: [added] });
      expect(activity.damage.parts).toEqual([existing, added]);
    });

    it("allowCritical enables damage.critical.allow", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, { allowCritical: true });
      expect(activity.damage.critical.allow).toBe(true);
    });
  });

  describe("summon overrides", () => {
    it("sets midiProperties for a summon type override and forwards profileKeys to the manager", async () => {
      const addProfilesToActivity = vi.fn();
      const e = makeEnricher({ manager: { addProfilesToActivity } });
      const activity = makeActivity();
      const summons = { match: { proficiency: true } };
      await e._applyActivityDataOverride(activity, {
        type: "summon",
        profileKeys: ["ArtificerCannon"],
        summons,
      });
      expect(activity.midiProperties).toEqual({ autoTargetAction: "none", confirmTargets: "never" });
      expect(addProfilesToActivity).toHaveBeenCalledWith(activity, ["ArtificerCannon"], summons);
    });

    it("skips profileKeys when there is no manager but still sets summon midiProperties", async () => {
      const e = makeEnricher({ manager: null });
      const activity = makeActivity({ type: "summon" });
      await e._applyActivityDataOverride(activity, { profileKeys: ["ArtificerCannon"] });
      expect(activity.midiProperties).toEqual({ autoTargetAction: "none", confirmTargets: "never" });
    });

    it("keeps midiOtherActivityCompatible beside the summon midiProperties", async () => {
      const e = makeEnricher();
      const activity = makeActivity({ type: "summon" });
      await e._applyActivityDataOverride(activity, { midiOtherActivityCompatible: false });
      expect(activity.midiProperties).toEqual({
        autoTargetAction: "none", confirmTargets: "never", otherActivityCompatible: false,
      });
    });
  });

  describe("midiOtherActivityCompatible", () => {
    it("writes the midi property whether or not midi is installed", async () => {
      const e = makeEnricher();
      const activity = makeActivity({ midiProperties: { confirmTargets: "default" } });
      await e._applyActivityDataOverride(activity, { midiOtherActivityCompatible: false });
      expect(activity.midiProperties).toEqual({ confirmTargets: "default", otherActivityCompatible: false });
    });

    it("leaves the activity alone when unset, and data still wins", async () => {
      const e = makeEnricher();
      const untouched = await e._applyActivityDataOverride(makeActivity(), {});
      expect(untouched.midiProperties).toBeUndefined();
      const merged = await e._applyActivityDataOverride(makeActivity(), {
        midiOtherActivityCompatible: false,
        data: { midiProperties: { otherActivityCompatible: true } },
      });
      expect(merged.midiProperties.otherActivityCompatible).toBe(true);
    });
  });

  describe("data merge overrides", () => {
    it("deep merges data with dotted-key expansion and wholesale array replacement", async () => {
      const e = makeEnricher();
      const activity = makeActivity({
        damage: { parts: [{ number: 1, denomination: 6 }], critical: { allow: false } },
        uses: { spent: 0, max: "3" },
      });
      const result = await e._applyActivityDataOverride(activity, {
        data: {
          "damage.parts": [{ number: 2, denomination: 8 }],
          uses: { max: "5" },
          inserted: { a: 1 },
        },
      });
      // dotted key expanded and merged into the existing damage object
      expect(result.damage.parts).toEqual([{ number: 2, denomination: 8 }]);
      expect(result.damage.critical).toEqual({ allow: false });
      // nested objects merge key-wise
      expect(result.uses).toEqual({ spent: 0, max: "5" });
      // new top-level keys inserted
      expect(result.inserted).toEqual({ a: 1 });
      // merge is in place
      expect(result).toBe(activity);
    });

    it("accepts data as a function", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      const result = await e._applyActivityDataOverride(activity, {
        data: () => ({ name: "From Function" }),
      });
      expect(result.name).toBe("From Function");
    });
  });

  describe("misc overrides", () => {
    it("resolves transform profile uuids for empty-mode transform activities", async () => {
      const e = makeEnricher({ is2014: true });
      const profiles: any[] = [{ name: "Wolf" }];
      const activity = makeActivity({ type: "transform", transform: { mode: "" }, profiles });
      await e._applyActivityDataOverride(activity, {});
      expect(resolveTransformProfileUuids).toHaveBeenCalledWith({ profiles, is2014: true });

      vi.mocked(resolveTransformProfileUuids).mockClear();
      const modeSet = makeActivity({ type: "transform", transform: { mode: "cr" }, profiles });
      await e._applyActivityDataOverride(modeSet, {});
      expect(resolveTransformProfileUuids).not.toHaveBeenCalled();
    });

    it("routes addSpellUuid through the cast activity spell lookup with the 2024 flag", async () => {
      const e = makeEnricher({ is2024: true });
      e._addCompendiumSpellToCastActivity = vi.fn(async (_spell: string, activity: any) => activity);
      const activity = makeActivity({ type: "cast" });
      await e._applyActivityDataOverride(activity, { addSpellUuid: "Fireball" });
      expect(e._addCompendiumSpellToCastActivity).toHaveBeenCalledWith("Fireball", activity, { use2024Spells: true, anyRules: false });
    });

    it("falls back to the other ruleset's printing only when addSpellUuidAnyRules opts in", async () => {
      const original = DDBEnricherFactoryMixin.getCompendiumSpellUuidsFromNames;
      const lookup = vi.fn(async (_names: string[], { use2024Spells }: { use2024Spells?: boolean } = {}) =>
        (use2024Spells ? [] : [{ uuid: "Compendium.world.spells.Item.snare2014", name: "Snare" }]) as any);
      DDBEnricherFactoryMixin.getCompendiumSpellUuidsFromNames = lookup;
      try {
        const e = makeEnricher({ is2024: true });
        const strict = makeActivity({ type: "cast", spell: {} });
        await e._addCompendiumSpellToCastActivity("Snare", strict, { use2024Spells: true });
        expect(strict.spell.uuid).toBeUndefined();
        const optIn = makeActivity({ type: "cast", spell: {} });
        await e._addCompendiumSpellToCastActivity("Snare", optIn, { use2024Spells: true, anyRules: true });
        expect(optIn.spell.uuid).toBe("Compendium.world.spells.Item.snare2014");
      } finally {
        DDBEnricherFactoryMixin.getCompendiumSpellUuidsFromNames = original;
      }
    });

    it("waives the components of a spell cast from a magic item, not from a feature", async () => {
      const addSpell = vi.fn(async (_spell: string, activity: any) => activity);
      const item = makeEnricher({ document: makeDocument({ type: "equipment" }) });
      item._addCompendiumSpellToCastActivity = addSpell;
      const itemCast = makeActivity({ type: "cast", spell: { properties: [] } });
      await item._applyActivityDataOverride(itemCast, { addSpellUuid: "Airbag" });
      expect(itemCast.spell.properties).toEqual(["vocal", "somatic", "material"]);

      const feature = makeEnricher({ document: makeDocument({ type: "feat" }) });
      feature._addCompendiumSpellToCastActivity = addSpell;
      const featureCast = makeActivity({ type: "cast", spell: { properties: [] } });
      await feature._applyActivityDataOverride(featureCast, { addSpellUuid: "Misty Step" });
      expect(featureCast.spell.properties).toEqual([]);

      // an item whose text keeps a component sets the properties itself
      const keeps = makeActivity({ type: "cast", spell: { properties: ["material"] } });
      await item._applyActivityDataOverride(keeps, { addSpellUuid: "Airbag" });
      expect(keeps.spell.properties).toEqual(["material"]);
    });

    it("allowMagical sets restrictions.allowMagical", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, { allowMagical: true });
      expect(activity.restrictions.allowMagical).toBe(true);
    });

    it("noeffect flags the activity and leaves the document flags alone", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      await e._applyActivityDataOverride(activity, { noeffect: true });
      expect(foundry.utils.getProperty(activity, "flags.ddbimporter.noeffect")).toBe(true);
      expect(foundry.utils.hasProperty(e.document, "flags.ddbimporter.noeffect")).toBe(false);
      expect(foundry.utils.hasProperty(e.document, "flags.ddbimporter.noEffectIds")).toBe(false);
    });

    it("invokes the override func hook with the activity after all other overrides", async () => {
      const e = makeEnricher();
      const activity = makeActivity();
      const func = vi.fn(async ({ activity: act }: { activity: any }) => {
        act.custom = act.name;
      });
      await e._applyActivityDataOverride(activity, { name: "Hooked", func });
      expect(func).toHaveBeenCalledTimes(1);
      expect(activity.custom).toBe("Hooked");
    });
  });
});

// =============================================================================
// applyActivityOverride
// =============================================================================
describe("DDBEnricherFactoryMixin.applyActivityOverride", () => {
  it("returns the activity untouched and records originalActivity when no hint is loaded", async () => {
    const e = makeEnricher({ loadedEnricher: null });
    const activity = makeActivity();
    const before = foundry.utils.deepClone(activity);
    const result = await e.applyActivityOverride(activity);
    expect(result).toBe(activity);
    expect(result).toEqual(before);
    expect(e.originalActivity).toBe(activity);
  });

  it("applies the loaded enricher's activity hint", async () => {
    const e = makeEnricher({
      loadedEnricher: { activity: { name: "Hinted", targetSelf: true } },
    });
    const activity = makeActivity();
    const result = await e.applyActivityOverride(activity);
    expect(result.name).toBe("Hinted");
    expect(result.target.affects.type).toBe("self");
    expect(e.originalActivity).toBe(activity);
  });
});

// =============================================================================
// addDocumentAdvancements
// =============================================================================
describe("DDBEnricherFactoryMixin.addDocumentAdvancements", () => {
  it("keys advancements by _id, flattening nested arrays and skipping id-less entries", async () => {
    const e = makeEnricher({
      document: makeDocument({ system: { advancement: null } }),
    });
    const advA = { _id: "advA", type: "ScaleValue" };
    const advB = { _id: "advB", type: "ItemGrant" };
    const noId = { type: "Broken" };
    const result = await e.addDocumentAdvancements([advA, [advB, noId]] as any);
    expect(result).toBe(e.document);
    expect(result.system.advancement).toEqual({ advA, advB });
  });

  it("returns the document unchanged when system has no advancement key", async () => {
    const e = makeEnricher({ document: makeDocument({ system: {} }) });
    const result = await e.addDocumentAdvancements([{ _id: "advA", type: "ScaleValue" }] as any);
    expect(result).toBe(e.document);
    expect("advancement" in result.system).toBe(false);
  });

  it("falls back to the loaded enricher's additionalAdvancements", async () => {
    const adv = { _id: "advC", type: "ScaleValue" };
    const e = makeEnricher({
      document: makeDocument({ system: { advancement: {} } }),
      loadedEnricher: { additionalAdvancements: [adv] },
    });
    const result = await e.addDocumentAdvancements();
    expect(result.system.advancement).toEqual({ advC: adv });
  });

  it("converts an array-shaped advancement field to an id-keyed object before adding", async () => {
    const existing = { _id: "advOld", type: "ItemGrant" };
    const adv = { _id: "advNew", type: "ScaleValue" };
    const e = makeEnricher({ document: makeDocument({ system: { advancement: [existing] } }) });
    const result = await e.addDocumentAdvancements([adv] as any);
    expect(Array.isArray(result.system.advancement)).toBe(false);
    expect(result.system.advancement).toEqual({ advOld: existing, advNew: adv });
  });

  it("leaves the advancement field untouched when there is nothing to add", async () => {
    const advancement: any[] = [];
    const e = makeEnricher({ document: makeDocument({ system: { advancement } }) });
    const result = await e.addDocumentAdvancements([] as any);
    expect(result.system.advancement).toBe(advancement);
  });
});

// =============================================================================
// addDocumentOverride
// =============================================================================
describe("DDBEnricherFactoryMixin.addDocumentOverride", () => {
  function makeOverrideEnricher(override: Record<string, any>, docFields: Record<string, any> = {}): any {
    return makeEnricher({
      document: makeDocument(docFields),
      loadedEnricher: { override },
    });
  }

  it("returns the document untouched with no override hint", async () => {
    const e = makeEnricher({ loadedEnricher: null });
    const before = foundry.utils.deepClone(e.document);
    const result = await e.addDocumentOverride();
    expect(result).toBe(e.document);
    expect(result).toEqual(before);
  });

  it("sets the Midi reaction condition from the document reaction flags on reaction activities only", async () => {
    effectModulesState.midiQolInstalled = true;
    const activities = () => ({
      react: makeActivity({ _id: "react", activation: { type: "reaction" } }),
      own: makeActivity({ _id: "own", activation: { type: "reaction" }, useConditionText: "reaction == 'isHit'" }),
      action: makeActivity({ _id: "action" }),
    });
    const damage = await makeOverrideEnricher({ midiDamageReaction: true }, {
      system: { description: { value: "", chat: "" }, activities: activities() },
    }).addDocumentOverride();
    expect(damage.system.activities.react.useConditionText).toBe("reaction == 'isDamaged'");
    expect(damage.system.activities.own.useConditionText).toBe("reaction == 'isHit'");
    expect(damage.system.activities.action.useConditionText).toBeUndefined();

    const manual = await makeOverrideEnricher({ midiManualReaction: true }, {
      system: { description: { value: "", chat: "" }, activities: activities() },
    }).addDocumentOverride();
    expect(manual.system.activities.react.useConditionText).toBe("false");

    effectModulesState.midiQolInstalled = false;
    const noMidi = await makeOverrideEnricher({ midiDamageReaction: true }, {
      system: { description: { value: "", chat: "" }, activities: activities() },
    }).addDocumentOverride();
    expect(noMidi.system.activities.react.useConditionText).toBeUndefined();
  });

  it("removeDamage resets the base damage only when the system has damage", async () => {
    const e = makeOverrideEnricher({ removeDamage: true }, {
      system: { description: { value: "", chat: "" }, damage: { base: { number: 2, denomination: 6 } } },
    });
    const result = await e.addDocumentOverride();
    expect(result.system.damage.base).toEqual({
      number: null,
      denomination: null,
      bonus: "",
      types: [],
      custom: { enabled: false, formula: "" },
      scaling: { mode: "whole", number: null, formula: "" },
    });

    const noDamage = makeOverrideEnricher({ removeDamage: true });
    const untouched = await noDamage.addDocumentOverride();
    expect("damage" in untouched.system).toBe(false);
  });

  it("sets the ddbimporter flag family from the retain/replace hints", async () => {
    const e = makeOverrideEnricher({
      replaceActivityUses: true,
      retainResourceConsumption: true,
      retainOriginalConsumption: true,
      retainChildUses: true,
      retainUseSpent: true,
      retainActivityUseSpent: true,
      ignoredConsumptionActivities: ["Second Wind"],
    });
    const result = await e.addDocumentOverride();
    expect(result.flags.ddbimporter).toMatchObject({
      replaceActivityUses: true,
      retainResourceConsumption: true,
      retainOriginalConsumption: true,
      retainChildUses: true,
      retainUseSpent: true,
      retainActivityUseSpent: true,
      ignoredConsumptionActivities: ["Second Wind"],
    });
  });

  it("keeps the activity name list form of retainActivityUseSpent", async () => {
    const e = makeOverrideEnricher({ retainActivityUseSpent: ["Concoct Elixir"] });
    const result = await e.addDocumentOverride();
    expect(result.flags.ddbimporter.retainActivityUseSpent).toEqual(["Concoct Elixir"]);
  });

  it("applies rangeSelf and noTemplate to the document system", async () => {
    const e = makeOverrideEnricher({ rangeSelf: true, noTemplate: true });
    const result = await e.addDocumentOverride();
    expect(result.system.range).toEqual({ value: null, units: "self", special: "" });
    expect(result.system.target.template).toEqual({
      count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft",
    });
  });

  it("sets uses wholesale and merges data over the document", async () => {
    const uses = { spent: 0, max: "2", recovery: [] };
    const e = makeOverrideEnricher({
      uses,
      data: { name: "Overridden Name", "system.requirements": "Level 5" },
    });
    const result = await e.addDocumentOverride();
    expect(result.system.uses).toEqual(uses);
    expect(result.name).toBe("Overridden Name");
    expect(result.system.requirements).toBe("Level 5");
    // the untouched description survives the merge
    expect(result.system.description.value).toBe("Base description.");
  });

  it("leaves parser generated uses alone when the uses override is empty", async () => {
    const parsed = { spent: 1, max: "4" };
    const e = makeOverrideEnricher({ uses: {} }, {
      system: { description: { value: "Base description.", chat: "" }, uses: parsed },
    });
    const result = await e.addDocumentOverride();
    expect(result.system.uses).toEqual(parsed);
  });

  it("appends descriptionSuffix to value, and to chat only when chat is non-empty", async () => {
    const emptyChat = makeOverrideEnricher({ descriptionSuffix: "<p>More.</p>" });
    const r1 = await emptyChat.addDocumentOverride();
    expect(r1.system.description.value).toBe("Base description.<p>More.</p>");
    expect(r1.system.description.chat).toBe("");

    const withChat = makeOverrideEnricher({ descriptionSuffix: "<p>More.</p>" }, {
      system: { description: { value: "V", chat: "C" } },
    });
    const r2 = await withChat.addDocumentOverride();
    expect(r2.system.description.value).toBe("V<p>More.</p>");
    expect(r2.system.description.chat).toBe("C<p>More.</p>");
  });

  it("appends the ddb macro description block", async () => {
    const e = makeEnricher({
      loadedEnricher: {
        override: { ddbMacroDescription: true },
        ddbMacroDescriptionData: { name: "fn", type: "feat" },
      },
    });
    const result = await e.addDocumentOverride();
    expect(result.system.description.value).toBe(
      "Base description.<hr><div class=\"ddb-macros-container\"><p>[[/ddbifunc functionName=\"fn\" functionType=\"feat\"]]</div></p></div>",
    );
  });

  it("invokes the override func hook with the enricher", async () => {
    const func = vi.fn(async ({ enricher }: { enricher: any }) => {
      enricher.data.name = "Renamed By Func";
    });
    const e = makeOverrideEnricher({ func });
    const result = await e.addDocumentOverride();
    expect(func).toHaveBeenCalledTimes(1);
    expect(result.name).toBe("Renamed By Func");
  });
});

// =============================================================================
// _getActivityDataFromAction
// =============================================================================

/**
 * An action hint that matches nothing used to return silently, so a feature came through
 * an activity short with nothing in the log to say why. DDB drops an action from the payload
 * whenever it hangs off a builder toggle the character has switched off, and renames them
 * without notice ("Remove Grotesque Growth" became "Restore Grotesque Growth"), so this is
 * the only signal for a hint that has gone stale against a live character.
 */
describe("DDBEnricherFactoryMixin._getActivityDataFromAction", () => {
  function makeActionEnricher(actions: any[]): any {
    return makeEnricher({
      ddbParser: {
        originalName: "Grotesque Growth",
        ddbCharacter: {
          _characterFeatureFactory: {
            getActions: () => actions,
            getFeatureFromAction: async () => ({ system: { activities: {} }, effects: [] }),
          },
        },
      },
    });
  }

  it("warns and yields nothing when no action matches the hint", async () => {
    const { logger } = await import("../../../src/lib/_module");
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    const e = makeActionEnricher([]);

    const result = await e._getActivityDataFromAction({ name: "Remove Grotesque Growth", type: "class" }, 0);

    expect(result).toEqual({ activities: {}, effects: [], advancements: [] });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("Remove Grotesque Growth");
    expect(warn.mock.calls[0][0]).toContain("Grotesque Growth");
    warn.mockRestore();
  });

  it("stays quiet when the action is there", async () => {
    const { logger } = await import("../../../src/lib/_module");
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    const e = makeActionEnricher([{ name: "Grotesque Growth" }]);

    await e._getActivityDataFromAction({ name: "Grotesque Growth", type: "class" }, 0);

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("preserves a generated action activity's snippet description when copying it", async () => {
    const source = makeActivity({
      _id: "utilitySource123",
      name: "Grotesque Growth",
      description: { value: "The parsed DDB action snippet." },
    });
    const e = makeEnricher({
      ddbParser: {
        originalName: "Grotesque Growth",
        ddbCharacter: {
          _characterFeatureFactory: {
            getActions: () => [{ name: "Grotesque Growth" }],
            getFeatureFromAction: async () => ({
              system: { activities: { utilitySource123: source } },
              effects: [],
            }),
          },
        },
      },
    });

    const result = await e._getActivityDataFromAction({ name: "Grotesque Growth", type: "class" }, 0);
    const [copied] = Object.values(result.activities) as any[];

    expect(copied.description.value).toBe("The parsed DDB action snippet.");
    expect(copied).not.toBe(source);
  });

  function makeMultiActivityEnricher(keys: string[]): any {
    const activities = Object.fromEntries(keys.map((key) => [key, makeActivity({ _id: key, name: key })]));
    return makeEnricher({
      ddbParser: {
        originalName: "Grotesque Growth",
        ddbCharacter: {
          _characterFeatureFactory: {
            getActions: () => [{ name: "Grotesque Growth" }],
            getFeatureFromAction: async () => ({ system: { activities }, effects: [] }),
          },
        },
      },
    });
  }

  // the collision fallback used to recompute one constant key, so a third activity sharing the
  // first 13 characters of its key looped forever
  it("gives activities sharing a key prefix consecutive free keys", async () => {
    const e = makeMultiActivityEnricher(["sharedPrefix1AAA", "sharedPrefix1BBB", "sharedPrefix1CCC"]);
    const result = await e._getActivityDataFromAction({ name: "Grotesque Growth", type: "class" }, 0);
    expect(Object.keys(result.activities)).toEqual(["sharedPrefix1Ne0", "sharedPrefix1Ne1", "sharedPrefix1Ne2"]);
  });

  it("keeps a two digit suffix within a 16 character id", async () => {
    const e = makeMultiActivityEnricher(["sharedPrefix1AAA"]);
    const result = await e._getActivityDataFromAction({ name: "Grotesque Growth", type: "class" }, 12);
    expect(Object.keys(result.activities)).toEqual(["sharedPrefixNe12"]);
  });
});

/**
 * An action whose own enricher makes an activity free records it in
 * ignoredConsumptionActivityIds; the copy on the host feature must be recorded too, or
 * post-import consumption linking reads its empty targets as unlinked and charges the pool.
 */
describe("DDBEnricherFactoryMixin._addActivityHintAdditionalActivities free action copies", () => {
  function makeFreeActionEnricher(hint: Record<string, any>): any {
    const data = makeDocument({ system: { activities: {}, description: { value: "" } } });
    const ddbParser: any = {
      data,
      originalName: "Channel Divinity",
      isAction: false,
      ddbCharacter: {
        _characterFeatureFactory: {
          getActions: () => [{ name: "Channel Divinity: Free Option" }],
          getFeatureFromAction: async () => ({
            system: { activities: { freeActivity1234: makeActivity({ _id: "freeActivity1234", name: "Free Option" }) } },
            effects: [],
            flags: { ddbimporter: { ignoredConsumptionActivityIds: ["freeActivity1234"] } },
          }),
        },
      },
    };
    return makeEnricher({
      activityGenerator: class {},
      ddbParser,
      document: data,
      loadedEnricher: { additionalActivities: [{ action: { name: "Channel Divinity: Free Option", type: "class" }, ...hint }] },
    });
  }

  it("records the copy as free when the hint has no overrides", async () => {
    const e = makeFreeActionEnricher({});
    await e._addActivityHintAdditionalActivities(e.ddbParser);

    expect(Object.keys(e.document.system.activities)).toEqual(["freeActivity1Ne0"]);
    expect(foundry.utils.getProperty(e.document, "flags.ddbimporter.ignoredConsumptionActivityIds"))
      .toEqual(["freeActivity1Ne0"]);
  });

  it("records the renamed id when the overrides give the copy a new id", async () => {
    const e = makeFreeActionEnricher({ overrides: { id: "renamedFree12345", addItemConsume: true } });
    await e._addActivityHintAdditionalActivities(e.ddbParser);

    expect(e.document.system.activities.renamedFree12345.consumption.targets).toEqual([]);
    expect(foundry.utils.getProperty(e.document, "flags.ddbimporter.ignoredConsumptionActivityIds"))
      .toEqual(["renamedFree12345"]);
  });
});

// =============================================================================
// _keepRegionPlacingDocument
// =============================================================================
describe("DDBEnricherFactoryMixin._keepRegionPlacingDocument", () => {
  // Seen live: a potion with one use deleted itself as it was drunk, dnd5e's createRegion hook then
  // found no activity behind the region's uuid, and the region was placed with no behaviors.
  const placer = { behaviors: [{ type: "difficultTerrain", config: { types: [] } }] };

  it("stops a consumable that places region behaviors from destroying itself", async () => {
    const e = makeEnricher({
      document: makeDocument({ system: { uses: { max: "1", spent: 0, autoDestroy: true }, activities: { a1: placer } } }),
    });
    await e.addDocumentOverride();
    expect(e.document.system.uses.autoDestroy).toBe(false);
  });

  it("leaves a consumable with no region behaviors to destroy itself as before", async () => {
    const e = makeEnricher({
      document: makeDocument({ system: { uses: { max: "1", spent: 0, autoDestroy: true }, activities: { a1: { behaviors: [] }, a2: {} } } }),
    });
    await e.addDocumentOverride();
    expect(e.document.system.uses.autoDestroy).toBe(true);
  });

  it("does not count a region display, which is read before the region exists", async () => {
    const display = { behaviors: [{ type: "ddbDisplay", config: { profile: "damage-fire" } }] };
    const e = makeEnricher({
      document: makeDocument({ system: { uses: { max: "1", spent: 0, autoDestroy: true }, activities: { a1: display } } }),
    });
    await e.addDocumentOverride();
    expect(e.document.system.uses.autoDestroy).toBe(true);
  });

  it("does not switch auto-destroy on, or add uses, where there were none", async () => {
    const e = makeEnricher({ document: makeDocument({ system: { activities: { a1: placer } } }) });
    await e.addDocumentOverride();
    expect(e.document.system.uses?.autoDestroy).toBeUndefined();
  });

  it("makes a single-use potion that places a region spend its stack's quantity", async () => {
    const own = { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } };
    const e = makeEnricher({
      ddbParser: { originalName: "Alchemist's Fire" },
      document: makeDocument({
        type: "consumable",
        name: "Alchemist's Fire",
        system: {
          type: { value: "potion" },
          uses: { max: "1", spent: 0, recovery: [], autoDestroy: true },
          activities: { a1: { ...placer, consumption: { targets: [own] } } },
        },
      }),
    });
    await e.addDocumentOverride();
    expect(e.document.system.uses).toEqual({ max: "", spent: null, recovery: [], autoDestroy: false });
    expect(e.document.system.activities.a1.consumption.targets).toEqual([
      { type: "material", target: "alchemists-fire", value: "1", scaling: { mode: "", formula: "" } },
    ]);
  });

  it.each(["wondrous", "trinket"])("leaves a %s consumable keeping its spent use", async (subtype) => {
    const own = { type: "itemUses", target: "", value: "1", scaling: {} };
    const e = makeEnricher({
      document: makeDocument({
        type: "consumable",
        system: {
          type: { value: subtype },
          uses: { max: "1", spent: 0, recovery: [], autoDestroy: true },
          activities: { a1: { ...placer, consumption: { targets: [own] } } },
        },
      }),
    });
    await e.addDocumentOverride();
    expect(e.document.system.uses).toMatchObject({ max: "1", autoDestroy: false });
    expect(e.document.system.activities.a1.consumption.targets).toEqual([own]);
  });

  it("leaves a consumable with several uses keeping them", async () => {
    const e = makeEnricher({
      document: makeDocument({
        type: "consumable",
        system: { type: { value: "potion" }, uses: { max: "3", spent: 0, recovery: [], autoDestroy: true }, activities: { a1: placer } },
      }),
    });
    await e.addDocumentOverride();
    expect(e.document.system.uses).toMatchObject({ max: "3", autoDestroy: false });
  });
});

// =============================================================================
// spendOwnQuantity
// =============================================================================
describe("DDBEnricherFactoryMixin override spendOwnQuantity", () => {
  it("swaps only the item's own uses for a material target on its identifier", async () => {
    const own = { type: "itemUses", target: "", value: "1", scaling: {} };
    const ownById = { type: "itemUses", target: "docid1234567890", value: "1", scaling: {} };
    const other = { type: "itemUses", target: "otherItem123456", value: "1", scaling: {} };
    const activityUses = { type: "activityUses", target: "", value: "1", scaling: {} };
    const e = makeEnricher({
      loadedEnricher: { override: { spendOwnQuantity: true }, documentIdentifier: "bottled-bind" },
      document: makeDocument({
        type: "consumable",
        system: {
          uses: { max: "1", spent: 0, recovery: [], autoDestroy: true },
          activities: {
            a1: { consumption: { targets: [own] } },
            a2: { consumption: { targets: [ownById, other, activityUses] } },
            a3: { consumption: { targets: [] } },
          },
        },
      }),
    });
    await e.addDocumentOverride();
    const material = { type: "material", target: "bottled-bind", value: "1", scaling: {} };
    expect(e.document.system.activities.a1.consumption.targets).toEqual([material]);
    expect(e.document.system.activities.a2.consumption.targets).toEqual([material, other, activityUses]);
    expect(e.document.system.activities.a3.consumption.targets).toEqual([]);
    expect(e.document.system.activities.a1.flags.ddbimporter.ownMaterial).toBe(true);
    expect(e.document.system.activities.a2.flags.ddbimporter.ownMaterial).toBe(true);
    expect(e.document.system.activities.a3.flags).toBeUndefined();
    expect(e.document.system.uses).toEqual({ max: "", spent: null, recovery: [], autoDestroy: false });
  });

  it("wins over uses the same override sets", async () => {
    const e = makeEnricher({
      loadedEnricher: {
        override: { spendOwnQuantity: true, uses: { max: "1", spent: 0, recovery: [], autoDestroy: true } },
        documentIdentifier: "x",
      },
      document: makeDocument({ type: "consumable", system: { uses: { max: "1", spent: 0, recovery: [] }, activities: {} } }),
    });
    await e.addDocumentOverride();
    expect(e.document.system.uses).toEqual({ max: "", spent: null, recovery: [], autoDestroy: false });
  });
});

// =============================================================================
// tracking effect
// =============================================================================
describe("DDBEnricherFactoryMixin consumable tracking effect", () => {
  const own = { type: "itemUses", target: "", value: "1", scaling: {} };

  function makeTrackedEnricher(override: Record<string, any> | null, docFields: Record<string, any> = {}): any {
    return makeEnricher({
      loadedEnricher: { override, documentIdentifier: "test-potion" },
      document: makeDocument({
        type: "consumable",
        name: "Test Potion",
        system: {
          description: { value: "", chat: "" },
          type: { value: "potion" },
          uses: { max: "1", spent: 0, recovery: [], autoDestroy: false },
          activities: {
            drink: { _id: "drink", consumption: { targets: [own] }, duration: { value: "10", units: "minute" }, effects: [] },
            follow: { _id: "follow", consumption: { targets: [] }, effects: [] },
          },
        },
        ...docFields,
      }),
    });
  }

  it("is created for a kept consumable, lasts as long as the spending activity and skips the rest", async () => {
    const e = makeTrackedEnricher({ spendOwnQuantity: true });
    const [tracker] = await e.createEffects();
    expect(tracker.name).toBe("Test Potion");
    expect(tracker.transfer).toBe(false);
    expect(tracker.duration).toMatchObject({ value: 10, units: "minutes", expiry: "turnStart" });
    expect(tracker.flags.ddbimporter.trackingEffect).toBe(true);
    expect(tracker.flags.ddbimporter.activityIdsExclude).toEqual(["follow"]);
  });

  it("is not created when the enricher opts out, for a consumable that destroys itself, or off a consumable", async () => {
    expect(await makeTrackedEnricher({ spendOwnQuantity: true, trackingEffect: false }).createEffects()).toEqual([]);
    expect(await makeTrackedEnricher(null).createEffects()).toEqual([]);
    expect(await makeTrackedEnricher({ spendOwnQuantity: true }, { type: "feat" }).createEffects()).toEqual([]);
  });

  it("is dropped from a spending activity that applies its own effect, and from the document when unlinked", async () => {
    const e = makeTrackedEnricher({ spendOwnQuantity: true });
    const tracker = { _id: "tracker", flags: { ddbimporter: { trackingEffect: true } } };
    e.document.effects = [tracker, { _id: "own" }];
    e.document.system.activities.drink.effects = [{ _id: "own" }, { _id: "tracker" }];
    await e.addDocumentOverride();
    expect(e.document.system.activities.drink.effects).toEqual([{ _id: "own" }]);
    expect(e.document.effects.map((effect: any) => effect._id)).toEqual(["own"]);
  });

  it("skips a spending activity that places a region, which shows how long it lasts", async () => {
    const e = makeTrackedEnricher({ spendOwnQuantity: true });
    e.document.system.activities.place = {
      _id: "place",
      consumption: { targets: [own] },
      behaviors: [{ type: "difficultTerrain", config: { types: [] } }],
      effects: [],
    };
    const [tracker] = await e.createEffects();
    expect(tracker.flags.ddbimporter.activityIdsExclude).toEqual(["follow", "place"]);

    delete e.document.system.activities.drink;
    expect(await e.createEffects()).toEqual([]);
  });

  it("stays where it is the spending activity's only effect", async () => {
    const e = makeTrackedEnricher({ spendOwnQuantity: true });
    e.document.effects = [{ _id: "tracker", flags: { ddbimporter: { trackingEffect: true } } }];
    e.document.system.activities.drink.effects = [{ _id: "tracker" }];
    await e.addDocumentOverride();
    expect(e.document.system.activities.drink.effects).toEqual([{ _id: "tracker" }]);
    expect(e.document.effects).toHaveLength(1);
  });
});

// dnd5e hides an unattuned item's casts itself; activities copied from actions need requireMagic for the same.
describe("item enricher default activity visibility", () => {
  const applyDefault = (DDBEnricherFactoryMixin.prototype as any)._applyDefaultActivityVisibility;
  const enricherFor = (requiresAttunement: boolean, type = "equipment") => ({
    enricherType: "item",
    data: { type },
    ddbParser: { requiresAttunement },
  });

  it("requires magic on activities of an item that requires attunement, a non-weapon's attacks included", () => {
    const activity: any = { type: "save" };
    applyDefault.call(enricherFor(true), activity);
    expect(activity.visibility.requireMagic).toBe(true);

    const bite: any = { type: "attack" };
    applyDefault.call(enricherFor(true), bite);
    expect(bite.visibility.requireMagic).toBe(true);
  });

  it("leaves a weapon's attacks and items without required attunement alone", () => {
    const attack: any = { type: "attack" };
    applyDefault.call(enricherFor(true, "weapon"), attack);
    expect(attack.visibility).toBeUndefined();

    const plain: any = { type: "damage" };
    applyDefault.call(enricherFor(false), plain);
    expect(plain.visibility).toBeUndefined();
  });

  it("does nothing outside items", () => {
    const activity: any = { type: "save" };
    applyDefault.call({ enricherType: "class", data: { type: "feat" }, ddbParser: { requiresAttunement: true } }, activity);
    expect(activity.visibility).toBeUndefined();
  });

  it("leaves the overrides' own value, however they set it", async () => {
    const e = makeEnricher({ enricherType: "item", ddbParser: { requiresAttunement: true } });
    const dotted = await e._applyActivityDataOverride(makeActivity({ type: "save" }), { data: { "visibility.requireMagic": false } });
    expect(foundry.utils.getProperty(dotted, "visibility.requireMagic")).toBe(false);
    const viaFunc = await e._applyActivityDataOverride(makeActivity({ type: "save" }), {
      func: ({ activity }: { activity: any }) => {
        foundry.utils.setProperty(activity, "visibility.requireMagic", false);
      },
    });
    expect(foundry.utils.getProperty(viaFunc, "visibility.requireMagic")).toBe(false);
  });

  it("requireMagic: false clears the default on an action-built activity", async () => {
    const e = makeEnricher({ enricherType: "item", data: { type: "equipment" }, ddbParser: { requiresAttunement: true } });
    const activity = makeActivity({ type: "save" });
    e._applyDefaultActivityVisibility(activity);
    await e._applyActivityDataOverride(activity, { requireMagic: false });
    expect(activity.visibility.requireMagic).toBe(false);
  });

  it("requireMagic: false clears the parser's flag, and true hides an activity that had none", async () => {
    const e = makeEnricher({ enricherType: "item" });
    const parsed = await e._applyActivityDataOverride(makeActivity({ visibility: { requireMagic: true } }), { requireMagic: false });
    expect(parsed.visibility.requireMagic).toBe(false);
    const hidden = await e._applyActivityDataOverride(makeActivity({ type: "attack" }), { requireMagic: true });
    expect(hidden.visibility.requireMagic).toBe(true);
  });
});

// =============================================================================
// _buildFeaturesFromAction: the action named like the feature
// =============================================================================

/**
 * DDB can ship several actions with the feature's own name (2024 Soulknife Psychic Blades has the
 * Action and the Bonus Action attack). The name match only supplies the feature's uses, so a
 * second match with the same uses is not a conflict.
 */
describe("DDBEnricherFactoryMixin._buildFeaturesFromAction name match", () => {
  const generated = (uses: Record<string, unknown>) => ({
    name: "Psychic Blades",
    flags: { ddbimporter: { originalName: "Psychic Blades" } },
    system: { activities: {}, uses },
    effects: [],
  });
  const noUses = { max: "", recovery: [], spent: 0 };
  const twice = { max: "2", recovery: [{ period: "sr", type: "recoverAll" }], spent: 0 };
  const once = { max: "1", recovery: [{ period: "lr", type: "recoverAll" }], spent: 0 };

  function makeNameMatchEnricher(features: any[]): any {
    let next = 0;
    return makeEnricher({
      ddbParser: {
        originalName: "Psychic Blades",
        ddbCharacter: {
          _characterFeatureFactory: {
            getActions: () => features.map((_, index) => ({ id: index + 1, name: "Psychic Blades" })),
            getFeatureFromAction: async () => features[next++],
          },
        },
      },
    });
  }

  async function build(features: any[]): Promise<{ match: any; warns: number }> {
    const { logger } = await import("../../../src/lib/_module");
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    try {
      const e = makeNameMatchEnricher(features);
      await e._buildFeaturesFromAction({ name: "Psychic Blades", type: "class" });
      return { match: e.activityNameMatchFeature, warns: warn.mock.calls.length };
    } finally {
      warn.mockRestore();
    }
  }

  it("keeps the first of two same-name actions without a warning when their uses agree", async () => {
    const first = generated(noUses);
    const { match, warns } = await build([first, generated(noUses)]);
    expect(match).toBe(first);
    expect(warns).toBe(0);
  });

  it("takes a later same-name action whose uses the first lacks", async () => {
    const second = generated(twice);
    const { match, warns } = await build([generated(noUses), second]);
    expect(match).toBe(second);
    expect(warns).toBe(0);
  });

  it("keeps the first and warns when same-name actions have different uses", async () => {
    const first = generated(twice);
    const { match, warns } = await build([first, generated(once)]);
    expect(match).toBe(first);
    expect(warns).toBe(1);
  });
});
