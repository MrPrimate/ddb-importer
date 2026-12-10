// @vitest-environment jsdom
import DDBVehicle from "../../../src/parser/DDBVehicle";
import CompendiumHelper from "../../../src/lib/CompendiumHelper";
import DDBSummonsManager from "../../../src/parser/companions/DDBSummonsManager";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

function installVehicleStubs() {
  (globalThis as any).Actor = {
    implementation: class MockVehicleActor {
      name: string;
      type: string;
      constructor(data: { name: string; type: string }) {
        this.name = data.name;
        this.type = data.type;
      }

      toObject() {
        return {
          _id: "veh0000000000001",
          name: this.name,
          type: this.type,
          items: [],
          effects: [],
          flags: {},
          prototypeToken: { name: this.name, width: 1, height: 1, texture: { src: "" } },
          system: {
            abilities: {
              str: { value: 10 },
              dex: { value: 10 },
              con: { value: 10 },
              int: { value: 10 },
              wis: { value: 10 },
              cha: { value: 10 },
            },
            attributes: {
              ac: { flat: null, motionless: "" },
              hp: { value: 0, max: 0, dt: null, mt: null },
              actions: { stations: false, max: 0, thresholds: { 0: null, 1: null, 2: null } },
              capacity: { creature: "", cargo: { value: 0, units: "tn" } },
              movement: { units: "ft", speeds: {} },
              travel: { paces: {}, speeds: {} },
              price: { value: 0, denomination: "gp" },
            },
            crew: { max: 0, value: [] },
            passengers: { max: 0, value: [] },
            details: { type: "water", biography: { value: "" } },
            source: {},
            traits: {
              size: "lg",
              dimensions: "",
              di: { value: [], custom: "" },
              ci: { value: [], custom: "" },
              keel: { value: 0, units: "ft" },
              beam: { value: 0, units: "ft" },
            },
          },
        };
      }
    },
  };
}

function makeVehicleSource(overrides: Partial<IDDBVehicleSourceData> = {}): IDDBVehicleSourceData {
  const poisonImmunityId = CONFIG.DDB.damageAdjustments.find((a) => a.type === 2 && a.name.toLowerCase() === "poison")!.id;
  const psychicImmunityId = CONFIG.DDB.damageAdjustments.find((a) => a.type === 2 && a.name.toLowerCase() === "psychic")!.id;
  const blindedId = CONFIG.DDB.conditions.find((c) => c.definition.name.toLowerCase() === "blinded")!.definition.id;
  const charmedId = CONFIG.DDB.conditions.find((c) => c.definition.name.toLowerCase() === "charmed")!.definition.id;

  return {
    id: "1",
    name: "Sailing Ship",
    url: "https://www.dndbeyond.com/vehicles/sailing-ship",
    avatarUrl: "https://ddb.example/ship-token.png",
    largeAvatarUrl: "https://ddb.example/ship-large.png",
    isHomebrew: false,
    sources: [{ sourceId: 39, sourceType: 1 }],
    configurations: [
      { key: "EAS", value: false },
      { key: "AT", value: true },
      { key: "PCMT", value: "vehicle" },
      { key: "DT", value: "ship" },
      { key: "ST", value: "dimension" },
    ],
    stats: [
      { id: 1, value: 20 }, // STR +5
      { id: 2, value: 7 }, // DEX -2
      { id: 3, value: 17 }, // CON +3
      { id: 4, value: 0 },
      { id: 5, value: 0 },
      { id: 6, value: 0 },
    ],
    sizeId: 7, // Gargantuan
    length: 100,
    width: 20,
    weight: null,
    cargoCapacity: 200000, // 100 tons
    creatureCapacity: [
      { capacity: 20, type: "crew", sizeId: null },
      { capacity: 15, type: "passengers", sizeId: 4 },
    ],
    travelPace: 1320,
    description: "<p>A sturdy ocean vessel.</p>",
    damageImmunities: [poisonImmunityId, psychicImmunityId],
    conditionImmunities: [blindedId, charmedId],
    components: [
      {
        definitionKey: "sails-key",
        displayOrder: 2,
        isPrimaryComponent: false,
        groupType: "component",
        description: "<p>Canvas sails.</p>",
        definition: {
          name: "Sails",
          groupType: "component",
          types: [{ type: "movement" }],
          armorClass: 12,
          hitPoints: 100,
          damageThreshold: null,
          mishapThreshold: null,
          speeds: [{ type: "water", modes: [{ movementId: 4, value: 35, restrictionsText: "" }] }],
          actions: [],
        },
      },
      {
        definitionKey: "hull-key",
        displayOrder: 1,
        isPrimaryComponent: true,
        groupType: "component",
        description: "<p>Oak planks reinforced with iron.</p>",
        definition: {
          name: "Hull",
          groupType: "component",
          types: [{ type: "hull" }],
          armorClass: 15,
          hitPoints: 300,
          damageThreshold: 15,
          mishapThreshold: null,
          costs: [{ value: 10000 }],
          speeds: [],
          actions: [],
        },
      },
      {
        definitionKey: "ballista-key",
        displayOrder: 3,
        isPrimaryComponent: false,
        groupType: "weapon",
        description: "<p><em>Ranged Weapon Attack:</em> +6 to hit, range 120/480 ft., one target. <em>Hit:</em> 16 (3d10) piercing damage.</p>",
        definition: {
          name: "Ballista",
          types: [{ type: "weapon" }],
          armorClass: 15,
          hitPoints: 50,
          damageThreshold: null,
          mishapThreshold: null,
          speeds: [],
          actions: [
            {
              name: "",
              fixedToHit: 6,
              description: "<p><em>Ranged Weapon Attack:</em> +6 to hit, range 120/480 ft., one target. <em>Hit:</em> 16 (3d10) piercing damage.</p>",
              range: { range: 120, longRange: 480 },
            },
          ],
        },
      },
    ],
    features: [
      {
        name: "Actions",
        description: "<p>On its turn, the ship can take 3 actions.</p>",
      },
    ],
    actionsText: "On its turn, the ship can take 3 actions.",
    componentActionSummaries: [],
    ...overrides,
  } as IDDBVehicleSourceData;
}

describe("DDBVehicle", () => {
  const originalActor = (globalThis as any).Actor;

  beforeEach(() => {
    installActivityConfigStubs();
    installVehicleStubs();
    vi.spyOn(CompendiumHelper, "existingActorCheck").mockImplementation(async (_type, actor) => actor);
    vi.spyOn(DDBSummonsManager.prototype, "init").mockResolvedValue(undefined);
  });

  afterEach(() => {
    (globalThis as any).Actor = originalActor;
    vi.restoreAllMocks();
  });

  it("throws when constructed without ddbVehicle source data", () => {
    expect(() => new DDBVehicle()).toThrow("DDBVehicle constructed without vehicle source data");
  });

  it("parses stats, immunities, capacity, dimensions, movement, actions, and components end-to-end", async () => {
    const source = makeVehicleSource();
    const originalOrder = source.components.map((c) => c.definitionKey);
    const vehicle = new DDBVehicle({ ddbVehicle: source });
    await vehicle.parse();

    const { system, items, flags } = vehicle.data;
    expect(system.abilities.str.value).toBe(20);
    expect(system.abilities.dex.value).toBe(7);
    expect(system.abilities.con.value).toBe(17);
    expect(vehicle.mods.str).toBe(5);
    expect(vehicle.mods.dex).toBe(-2);

    // Immunities
    expect(system.traits.di?.value).toEqual(["poison", "psychic"]);
    expect(system.traits.ci?.value).toEqual(["blinded", "charmed"]);

    // Size, dimensions, capacity
    expect(system.traits.size).toBe("grg");
    expect(system.traits.dimensions).toBe("(100 ft. by 20 ft.)");
    expect(system.traits.keel.value).toBe(100);
    expect(system.traits.beam.value).toBe(20);
    expect(system.attributes.capacity?.cargo).toEqual({ value: 100, units: "tn" });
    expect(system.crew.max).toBe(20);
    expect(system.passengers.max).toBe(15);
    expect(system.attributes.capacity?.creature).toBe("20 crew, 15 medium passengers");

    // Movement & actions
    expect(system.attributes.movement.speeds?.swim).toBe("35");
    expect(system.attributes.actions.max).toBe(3);

    // Price, AC (non-spelljammer adds DEX mod: 15 + (-2) = 13), HP, type
    expect(system.attributes.price).toEqual({ value: 10000, denomination: "gp" });
    expect(system.attributes.ac.flat).toBe(13);
    expect(system.attributes.hp.max).toBe(300);
    expect(system.attributes.hp.dt).toBe(15);
    expect(system.details.type).toBe("water");
    expect(flags.ddbimporter?.id).toBe("1");
    expect(flags.monsterMunch?.img).toBe("https://ddb.example/ship-large.png");

    // Components sorted by displayOrder (Hull=1, Sails=2, Ballista=3) without mutating source
    expect(source.components.map((c) => c.definitionKey)).toEqual(originalOrder);
    const names = items.map((item: any) => item.name);
    expect(names.indexOf("Hull")).toBeLessThan(names.indexOf("Sails"));
    expect(names.indexOf("Sails")).toBeLessThan(names.indexOf("Ballista"));
    expect(names).toContain("Actions");

    const hull = items.find((item: any) => item.name === "Hull") as any;
    expect(hull.type).toBe("equipment");
    expect(hull.system.hp.max).toBe(300);
    expect(hull.system.hp.dt).toBe(15);
    expect(hull.system.armor.value).toBe(15);

    const ballista = items.find((item: any) => item.name === "Ballista") as any;
    expect(ballista.type).toBe("weapon");
    expect(ballista.system.range).toMatchObject({ value: 120, long: 480 });
    const activities = Object.values(ballista.system.activities ?? {}) as any[];
    const attack = activities.find((a) => a.type === "attack");
    expect(attack).toBeDefined();
    expect(attack.attack).toMatchObject({ flat: true, bonus: "6" });
    expect(attack.damage.parts).toEqual(expect.arrayContaining([
      expect.objectContaining({ number: 3, denomination: 10, types: ["piercing"] }),
    ]));
  });

  it("falls back to avatarUrl when largeAvatarUrl is a GIF and marks stations when EAS is enabled", async () => {
    const vehicle = new DDBVehicle({
      ddbVehicle: makeVehicleSource({
        largeAvatarUrl: "https://ddb.example/animated.gif",
        configurations: [{ key: "EAS", value: true }],
      }),
    });
    await vehicle.parse();

    expect(vehicle.data.flags.monsterMunch?.img).toBe("https://ddb.example/ship-token.png");
    expect(vehicle.data.system.attributes.actions.stations).toBe(true);
  });

  it("deduplicates repeated component definitions and gives each copy a distinct _id", async () => {
    const source = makeVehicleSource();
    const secondBallista = foundry.utils.deepClone(source.components[2]);
    source.components.push(secondBallista);

    const vehicle = new DDBVehicle({ ddbVehicle: source });
    await vehicle.parse();

    const ballistas = vehicle.data.items.filter((item: any) => item.name.startsWith("Ballista"));
    expect(ballistas).toHaveLength(2);
    expect(ballistas[0]._id).not.toBe(ballistas[1]._id);
  });

  it("uses flat primary AC without DEX mod and air type for spelljammer vehicles", async () => {
    const vehicle = new DDBVehicle({
      ddbVehicle: makeVehicleSource({
        configurations: [
          { key: "PCMT", value: "vehicle" },
          { key: "DT", value: "spelljammer" },
        ],
      }),
    });
    await vehicle.parse();

    expect(vehicle.data.system.attributes.ac.flat).toBe(15);
    expect(vehicle.data.system.details.type).toBe("air");
  });
});
