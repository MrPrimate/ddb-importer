import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemCast, itemProperty, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Mastix, Whip of Erebos (Mythic Odysseys of Theros): +3 (DDB's modifier) and an extra 2d8
 * necrotic on every hit. DDB files the die with the healing as its restriction, which the parser
 * made a "Restriction:" attack; the die moves onto the whip's attack and the restricted attack
 * goes. Whip of the Dead heals 0 plus the situational bonus: half the necrotic damage dealt, which
 * no formula knows after resistances. Once per dusk an attack on your turn reaches 300 feet (Long
 * Lash, its own use; the item use the parser read from the text was that property). Erebos's Claim: an action casts circle of
 * death or dominate monster (undead only), save DC 18, each once per dusk; DDB's casts, shipped on a
 * live munch, take the same uses.
 */
export default class MastixWhipOfErebos extends DDBEnricherData {

  static CIRCLE = "Circle of Death";

  static DOMINATE = "Dominate Monster";

  static necrotic(): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["necrotic"] });
  }

  override get activity(): IDDBActivityData {
    return { data: { duration: { value: null, units: "", special: "", override: true } } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const heal = itemProperty("Whip of the Dead", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      condition: "When you hit with the whip: regain hit points equal to half the necrotic damage dealt (enter it as the situational bonus)",
      selfTarget: true,
      noeffect: true,
      data: { duration: { value: "", units: "inst", special: "", override: true } },
    });
    const activities: IDDBAdditionalActivity[] = [
      {
        init: { name: "Long Lash", type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: utils.namedIDStub("Long Lash", { prefix: "ddbItem" }) },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateConsumption: false,
          includeBaseDamage: true,
          damageParts: [MastixWhipOfErebos.necrotic()],
          activationOverride: { type: "action", value: 1, condition: "An attack with the whip on your turn, its range increased to 300 feet" },
          generateRange: true,
          rangeOverride: { override: true, value: "300", units: "ft", special: "" },
        },
        overrides: {
          addActivityConsume: true,
          allowCritical: true,
          noeffect: true,
          data: {
            attack: { type: { value: "melee", classification: "weapon" } },
            damage: { includeBase: true, parts: [MastixWhipOfErebos.necrotic()] },
            duration: { value: "", units: "inst", special: "", override: true },
            uses: { spent: 0, max: "1", recovery: [{ period: "dusk", type: "recoverAll", formula: "" }] },
          },
        },
      },
      {
        ...heal,
        build: {
          ...heal.build,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }),
        },
      },
    ];
    if (!shipped.includes(MastixWhipOfErebos.CIRCLE)) {
      activities.push(itemCast(MastixWhipOfErebos.CIRCLE, { dc: 18, perPeriod: "dusk" }));
    }
    if (!shipped.includes(MastixWhipOfErebos.DOMINATE)) {
      activities.push(itemCast(MastixWhipOfErebos.DOMINATE, { dc: 18, perPeriod: "dusk" }));
    }
    return activities;
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    // a live munch ships the casts, spending pooled item uses
    setItemCastUses(data, { limited: [MastixWhipOfErebos.CIRCLE, MastixWhipOfErebos.DOMINATE], period: "dusk" });
    setItemCastDetails(data, {
      [MastixWhipOfErebos.CIRCLE]: { dc: 18, activation: { type: "action", value: 1, condition: "While carrying the whip" } },
      [MastixWhipOfErebos.DOMINATE]: {
        dc: 18,
        activation: { type: "action", value: 1, condition: "While carrying the whip" },
        target: {
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          affects: { count: "1", type: "creature", choice: false, special: "Undead only" },
          prompt: false,
        } as Omit<I5eActivityTarget, "override">,
      },
    });
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      uses: { spent: 0, max: "", recovery: [] },
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        const restricted = Object.entries(activities).filter(([, activity]) => (activity.name ?? "").startsWith("Restriction:"));
        for (const [id] of restricted) delete activities[id];
        for (const activity of Object.values(activities)) {
          if (activity.type !== "attack" || activity.name) continue;
          const attack = activity as I5eAttackActivity;
          // only the die DDB filed under the restriction; should DDB drop the healing prose, the
          // parser puts it on the attack itself
          if ((attack.damage?.parts ?? []).some((part) => part.types?.includes("necrotic"))) continue;
          // a fresh array: the parser's activities can share their damage objects
          attack.damage = { ...attack.damage, parts: [...(attack.damage?.parts ?? []), MastixWhipOfErebos.necrotic()] };
        }
      },
    };
  }

}
