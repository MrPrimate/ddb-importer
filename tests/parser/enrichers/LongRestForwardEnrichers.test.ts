/**
 * Features used "when you finish a Short or Long Rest" keep a `shortRest` activation, and dnd5e's
 * long rest chat card lists only `longRest` activations, so each also gets a forward activity with
 * the long rest activation. These pin the forward's shape and that it points at its target's
 * pinned id: a forward whose id matches nothing fails only when the player clicks it.
 */
import * as ClassEnrichers from "../../../src/parser/enrichers/class/_module";
import DDBEnricherData from "../../../src/parser/enrichers/data/DDBEnricherData";
import Connoisseur from "../../../src/parser/enrichers/feat/Connoisseur";
import HewnForBattle from "../../../src/parser/enrichers/feat/HewnForBattle";
import InspiringLeader from "../../../src/parser/enrichers/feat/InspiringLeader";
import OrbExpertFortuneTeller from "../../../src/parser/enrichers/feat/OrbExpertFortuneTeller";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

beforeAll(() => {
  installActivityConfigStubs();
});

type TEnricher = new (options: any) => any;

function build(Enricher: TEnricher, options: any = {}): any {
  return makeEnricherData(Enricher, { name: "Test", actions: null, ...options });
}

function forwards(enricher: any): any[] {
  return (enricher.additionalActivities as any[]).filter((a) => a.init?.type === "forward");
}

/** The ids every non-forward activity is pinned to: the main activity and additional overrides. */
function pinnedIds(enricher: any): string[] {
  const extra = (enricher.additionalActivities as any[])
    .filter((a) => a.init?.type !== "forward")
    .map((a) => a.overrides?.id);
  return [enricher.activity?.id, ...extra].filter(Boolean);
}

describe("longRestForward", () => {
  it("builds a longRest forward at the target that spends nothing by default", () => {
    const forward = DDBEnricherData.longRestForward({ targetId: "utilityTargetId1", name: "Choice", condition: "Finish a long rest" });
    expect(forward.init).toEqual({ name: "Choice (Long Rest)", type: "forward" });
    expect(forward.overrides).toMatchObject({
      activationType: "longRest",
      activationCondition: "Finish a long rest",
      noConsumeTargets: true,
      data: { activity: { id: "utilityTargetId1" } },
    });
    expect(forward.overrides?.addItemConsume).toBeUndefined();
  });

  it("spends the feature's use itself when asked, as the target's consumption is skipped", () => {
    const forward = DDBEnricherData.longRestForward({ targetId: "utilityTargetId1", name: "Choice", condition: "", consumeItemUse: true });
    expect(forward.overrides).toMatchObject({ addItemConsume: true });
    expect(forward.overrides?.noConsumeTargets).toBeUndefined();
  });
});

describe("Short or Long Rest features forward to their pinned activity", () => {
  it.each([
    ["Hewn for Battle", HewnForBattle, {}, ["utilityThickHide"]],
    ["Orb Expert: Fortune Teller", OrbExpertFortuneTeller, {}, ["rollOrExFoTefNe0"]],
    ["Connoisseur", Connoisseur, {}, ["healConnoissfeat", "addGasBliHerIns1"]],
    ["Whispers of the Dead", ClassEnrichers.Rogue.WhispersOfTheDead, {}, ["utilityWOTDclass"]],
    ["Fiendish Resilience", ClassEnrichers.Warlock.FiendishResilience, {}, ["utilityFiReclass"]],
    ["Defensive Tactics (2024)", ClassEnrichers.Ranger.DefensiveTactics, {}, ["utilityDeTaclass"]],
    ["Hunter's Prey (2024)", ClassEnrichers.Ranger.HuntersPrey, {}, ["utilityHuPrclass"]],
    ["Inspiring Leader (chosen)", InspiringLeader, { ddbParser: { _chosen: [{ label: "Wisdom" }] } }, ["addBolPerTemHP0I"]],
    ["Inspiring Leader (muncher)", InspiringLeader, { ddbParser: { isMuncher: true } }, ["addBolsPeTeHPWi0", "addBolsPeTeHPCh1"]],
  ] as [string, TEnricher, any, string[]][])("%s", (_name, Enricher, options, targets) => {
    const enricher = build(Enricher, options);
    const built = forwards(enricher);
    expect(built.map((f) => f.overrides.data.activity.id)).toEqual(targets);
    expect(built.every((f) => f.overrides.activationType === "longRest")).toBe(true);
    // every target is an id the enricher pins, so the forward resolves after the build
    targets.forEach((id) => expect(pinnedIds(enricher)).toContain(id));
  });

  it.each([
    ["Defensive Tactics", ClassEnrichers.Ranger.DefensiveTactics],
    ["Hunter's Prey", ClassEnrichers.Ranger.HuntersPrey],
    ["Fiendish Resilience", ClassEnrichers.Warlock.FiendishResilience],
  ] as [string, TEnricher][])("%s's forward spends the use the choice spends", (_name, Enricher) => {
    const enricher = build(Enricher);
    expect(enricher.activity.addItemConsume).toBe(true);
    expect(forwards(enricher)[0].overrides.addItemConsume).toBe(true);
  });

  it.each([
    ["Defensive Tactics", ClassEnrichers.Ranger.DefensiveTactics],
    ["Hunter's Prey", ClassEnrichers.Ranger.HuntersPrey],
  ] as [string, TEnricher][])("2014 %s has a fixed choice and no forward", (_name, Enricher) => {
    expect(forwards(build(Enricher, { is2014: true }))).toEqual([]);
  });

  it.each([
    [false, ["addGuardian0IIII", "addInfiltrator4I", "addDreadnaught8I"]],
    [true, ["addGuardian0IIII", "addInfiltrator3I"]],
  ])("Armor Model (is2014 %s) forwards to each model's enchant activity", (is2014, targets) => {
    const enricher = build(ClassEnrichers.Artificer.ArmorModel, { is2014 });
    expect(forwards(enricher).map((f) => f.overrides.data.activity.id)).toEqual(targets);
    targets.forEach((id) => expect(pinnedIds(enricher)).toContain(id));
  });
});
